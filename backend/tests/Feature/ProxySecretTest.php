<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

it('does nothing until a secret is set', function () {
    config(['app.proxy_secret' => null]);

    $this->getJson('/api/health')->assertOk();
});

it('refuses requests that do not carry the secret once it is set', function () {
    config(['app.proxy_secret' => 's3cret']);

    $this->getJson('/api/health')->assertForbidden()->assertJsonPath('message', 'Forbidden.');
    $this->getJson('/api/health', ['X-Proxy-Secret' => 'wrong'])->assertForbidden();
    $this->getJson('/api/health', ['X-Proxy-Secret' => 's3cret'])->assertOk();
});

it('leaves the host\'s health check alone', function () {
    config(['app.proxy_secret' => 's3cret']);

    $this->get('/up')->assertOk();
});

it('limits by the address the proxy reports and ignores a made-up X-Forwarded-For', function () {
    config(['app.proxy_secret' => 's3cret']);
    $same = ['X-Proxy-Secret' => 's3cret', 'X-Client-Ip' => '198.51.100.9'];

    // 20 lookups a minute per address. A new fake X-Forwarded-For on each request must not help.
    foreach (range(1, 20) as $i) {
        $this->getJson('/api/rooms/code/ZZZZZZ', $same + ['X-Forwarded-For' => "203.0.113.{$i}"])->assertNotFound();
    }
    $this->getJson('/api/rooms/code/ZZZZZZ', $same + ['X-Forwarded-For' => '203.0.113.200'])->assertStatus(429);

    // A different visitor, as the proxy reports them, has their own allowance.
    $this->getJson('/api/rooms/code/ZZZZZZ', ['X-Proxy-Secret' => 's3cret', 'X-Client-Ip' => '198.51.100.10'])->assertNotFound();
});

it('ignores a malformed client address', function () {
    config(['app.proxy_secret' => 's3cret']);

    $this->getJson('/api/health', ['X-Proxy-Secret' => 's3cret', 'X-Client-Ip' => 'not-an-ip'])->assertOk();
});
