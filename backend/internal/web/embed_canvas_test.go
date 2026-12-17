//go:build embed

package web

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"testing/fstest"

	"github.com/Wei-Shaw/sub2api/internal/server/middleware"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func newCanvasTestServer(withCanvas bool) *FrontendServer {
	files := fstest.MapFS{
		"index.html": {Data: []byte(`<html><head><title>Vue</title></head><body>vue-app</body></html>`)},
	}
	if withCanvas {
		files["studio/index.html"] = &fstest.MapFile{Data: []byte(`<html><head><script nonce="__CSP_NONCE_VALUE__">theme()</script></head><body>canvas-app</body></html>`)}
		files["studio/assets/index-AbCd1234.js"] = &fstest.MapFile{Data: []byte(`console.log("canvas")`)}
		files["studio/logo.svg"] = &fstest.MapFile{Data: []byte(`<svg/>`)}
	}
	base := files["index.html"].Data
	cache := NewHTMLCache()
	cache.SetBaseHTML(base)
	return &FrontendServer{
		distFS:     files,
		fileServer: http.FileServer(http.FS(files)),
		baseHTML:   base,
		cache:      cache,
		settings:   &mockSettingsProvider{settings: map[string]string{"site_name": "豪API"}},
	}
}

func serveCanvasRequest(t *testing.T, server *FrontendServer, path string) *httptest.ResponseRecorder {
	t.Helper()
	router := gin.New()
	router.Use(func(c *gin.Context) {
		c.Set(middleware.CSPNonceKey, "canvas-nonce")
		c.Next()
	})
	router.Use(server.Middleware())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
	return w
}

func TestFrontendServer_Canvas(t *testing.T) {
	server := newCanvasTestServer(true)

	t.Run("redirects_bare_prefix", func(t *testing.T) {
		w := serveCanvasRequest(t, server, "/studio?x=1")
		assert.Equal(t, http.StatusMovedPermanently, w.Code)
		assert.Equal(t, "/studio/?x=1", w.Header().Get("Location"))
	})

	t.Run("serves_canvas_index_with_nonce", func(t *testing.T) {
		w := serveCanvasRequest(t, server, "/studio/")
		require.Equal(t, http.StatusOK, w.Code)
		assert.Contains(t, w.Body.String(), "canvas-app")
		assert.Contains(t, w.Body.String(), `nonce="canvas-nonce"`)
		assertNoStoreHTMLHeaders(t, w.Header())
	})

	t.Run("spa_routes_fall_back_to_canvas_index", func(t *testing.T) {
		for _, path := range []string{"/studio/canvas/abc", "/studio/create", "/studio/index.html", "/studio/assets/missing.js"} {
			w := serveCanvasRequest(t, server, path)
			require.Equal(t, http.StatusOK, w.Code, path)
			assert.Contains(t, w.Body.String(), "canvas-app", path)
			assert.NotContains(t, w.Body.String(), "vue-app", path)
		}
	})

	t.Run("serves_static_files_with_cache", func(t *testing.T) {
		w := serveCanvasRequest(t, server, "/studio/assets/index-AbCd1234.js")
		require.Equal(t, http.StatusOK, w.Code)
		assert.Contains(t, w.Body.String(), `console.log("canvas")`)
		assert.Equal(t, staticAssetsCacheControl, w.Header().Get("Cache-Control"))

		w = serveCanvasRequest(t, server, "/studio/logo.svg")
		require.Equal(t, http.StatusOK, w.Code)
		assert.Contains(t, w.Body.String(), "<svg/>")
		assert.Empty(t, w.Header().Get("Cache-Control"))
	})

	t.Run("path_traversal_stays_inside_canvas", func(t *testing.T) {
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = httptest.NewRequest(http.MethodGet, "/studio/", nil)
		require.True(t, server.serveCanvas(c, "/studio/../../index.html"))
		assert.Contains(t, w.Body.String(), "canvas-app")
		assert.NotContains(t, w.Body.String(), "vue-app")
	})

	t.Run("other_paths_still_use_vue_app", func(t *testing.T) {
		w := serveCanvasRequest(t, server, "/studiox")
		require.Equal(t, http.StatusOK, w.Code)
		assert.Contains(t, w.Body.String(), "vue-app")
	})
}

func TestFrontendServer_CanvasMissingFallsBackToVue(t *testing.T) {
	server := newCanvasTestServer(false)
	w := serveCanvasRequest(t, server, "/studio/")
	require.Equal(t, http.StatusOK, w.Code)
	assert.Contains(t, w.Body.String(), "vue-app")
}
