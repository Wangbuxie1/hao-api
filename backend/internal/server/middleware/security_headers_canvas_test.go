package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/Wei-Shaw/sub2api/internal/config"
	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

func TestSecurityHeaders_CanvasPolicy(t *testing.T) {
	cfg := config.CSPConfig{Enabled: true, Policy: config.DefaultCSPPolicy}
	handler := SecurityHeaders(cfg, nil)

	run := func(path string) string {
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = httptest.NewRequest(http.MethodGet, path, nil)
		handler(c)
		return w.Header().Get("Content-Security-Policy")
	}

	for _, path := range []string{"/studio", "/studio/", "/studio/canvas/abc"} {
		csp := run(path)
		assert.Contains(t, csp, "'wasm-unsafe-eval'", path)
		assert.Contains(t, csp, "media-src 'self' data: blob: https:", path)
		assert.Contains(t, csp, "'nonce-", path)
		assert.NotContains(t, csp, NonceTemplate, path)
		assert.NotContains(t, csp, "'unsafe-inline' 'wasm", path)
		assert.Contains(t, csp, "frame-ancestors 'none'", path)
	}

	for _, path := range []string{"/", "/keys", "/studiox"} {
		csp := run(path)
		assert.NotContains(t, csp, "'wasm-unsafe-eval'", path)
	}
}
