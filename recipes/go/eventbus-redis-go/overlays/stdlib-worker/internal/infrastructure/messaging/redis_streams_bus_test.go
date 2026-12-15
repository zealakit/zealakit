package messaging

import "testing"

func TestWorkerRedisStreamsEventBusConfig(t *testing.T) {
	bus := NewRedisStreamsEventBus(nil, "app-consumers", "worker-1")
	if bus == nil {
		t.Fatal("expected non-nil RedisStreamsEventBus")
	}
}
