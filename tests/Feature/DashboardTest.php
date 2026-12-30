<?php

use App\Models\Template;
use App\Models\User;

beforeEach(function () {
    $this->editor = route('post.create', Template::create(['title' => 'Standard', 'view' => 'standard']));
});

test('guests can use the editor without an account', function () {
    $this->get('/')->assertRedirect($this->editor);
    $this->get($this->editor)->assertOk();
});

test('authenticated users can use the editor', function () {
    $this->actingAs(User::factory()->create());

    $this->get('/')->assertRedirect($this->editor);
    $this->get($this->editor)->assertOk();
});

test('login, registration and settings are switched off', function (string $path) {
    $this->get($path)->assertNotFound();
})->with(['/login', '/register', '/forgot-password', '/settings/profile']);
