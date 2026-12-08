<?php

/**
 * @file
 * Checks real editorial access on disposable archived and active articles.
 */

use Drupal\node\Entity\Node;
use Drupal\path_alias\Entity\PathAlias;
use Drupal\user\Entity\User;
use GuzzleHttp\Client;
use GuzzleHttp\Cookie\CookieJar;

if (getenv('IPA_TEST_STACK') !== '1') {
  throw new RuntimeException('Archive editor checks require the disposable IPA_TEST_STACK.');
}
$marker = 'archivecontrols' . bin2hex(random_bytes(6));
$password = bin2hex(random_bytes(24));
$nodes = $aliases = $users = [];
$parse_html = static function (string $html): DOMXPath {
  $document = new DOMDocument();
  @$document->loadHTML($html);
  return new DOMXPath($document);
};
try {
  foreach (['design', 'patent', 'pbr', 'trademark', ''] as $manual) {
    foreach ([0, 1] as $archived) {
      $node = Node::create([
        'type' => 'article', 'title' => "$marker $manual $archived", 'status' => 1,
        'field_manual' => $manual, 'field_deleted' => $archived,
        'body' => ['value' => '<p>Archive controls body fixture</p>', 'format' => 'full_html'],
      ]);
      $node->save();
      $nodes[] = $node;

      // Create a second revision so the archived article has a history.
      if ($archived) {
        $node->setNewRevision(TRUE);
        $node->save();
      }
      $alias = PathAlias::create([
        'path' => '/node/' . $node->id(),
        'alias' => ($manual ? "/$manual" : '') . "/$marker-$archived",
        'langcode' => 'en',
      ]);
      $alias->save();
      $aliases[$node->id()] = $alias;
    }
  }

  // Repeat anonymous requests after authenticated ones to catch cache leakage.
  foreach (['anonymous', 'content_editor', 'administrator', 'anonymous'] as $role) {
    $client = new Client([
      'base_uri' => 'http://php', 'http_errors' => FALSE, 'timeout' => 30,

      // Ask BigPipe to send the editor tabs in the HTML this client parses.
      'cookies' => CookieJar::fromArray(['big_pipe_nojs' => '1'], 'php'),
    ]);
    if ($role !== 'anonymous') {
      $user = User::create([
        'name' => "$marker-$role", 'mail' => "$marker-$role@example.invalid",
        'pass' => $password, 'status' => 1, 'roles' => [$role],
      ]);
      $users[] = $user;
      $user->save();
      $login = $client->get('/user/login');
      $fields = [];
      foreach ($parse_html((string) $login->getBody())->query('//form[@id="user-login-form"]//input[@name]') as $input) {
        $fields[$input->getAttribute('name')] = $input->getAttribute('value');
      }
      $fields['name'] = $user->getAccountName();
      $fields['pass'] = $password;
      $login = $client->post('/user/login', ['form_params' => $fields]);
      if ($login->getStatusCode() !== 200 || !str_contains((string) $login->getBody(), 'user-logged-in')) {
        throw new RuntimeException("Cannot log in disposable $role.");
      }
    }
    foreach ($nodes as $node) {
      $canonical = '/node/' . $node->id();
      $archived = (string) $node->get('field_deleted')->value === '1';
      foreach ([$canonical, $aliases[$node->id()]->getAlias()] as $path) {
        $response = $client->get($path);
        $html = (string) $response->getBody();
        $xpath = $parse_html($html);
        $main_text = $xpath->query('//main')->item(0)?->textContent ?? '';
        if (
          $response->getStatusCode() !== 200 ||
          str_contains($html, 'This page has been archived.') !== $archived ||
          str_contains($main_text, 'Archive controls body fixture') === $archived ||
          $xpath->query('//main//h1')->length !== 1
        ) {
          throw new RuntimeException("Incorrect article body, notice or title for $role at $path.");
        }

        // Check which editor tabs Drupal exposes for each signed-in role.
        foreach (['edit', 'delete', 'manage-display', 'revisions'] as $operation) {
          $allowed = $role === 'administrator' || ($role === 'content_editor' && $operation === 'revisions');
          $links = $xpath->query('//main//nav[@aria-label="Tabs"]//a[@href="' . $canonical . '/' . $operation . '"]');
          if ($links->length !== (int) $allowed) {
            throw new RuntimeException("Missing, duplicate or unauthorized $operation tab for $role at $path.");
          }
        }
      }
      if ($archived && $role !== 'anonymous') {
        foreach ([$canonical . '/revisions', $canonical . '/revisions/' . $node->getRevisionId() . '/view'] as $path) {
          $response = $client->get($path);
          $html = (string) $response->getBody();
          if ($response->getStatusCode() !== 200 || str_contains($html, 'This page has been archived.')) {
            throw new RuntimeException("Archived revision route is unavailable for $role at $path.");
          }
          if (str_ends_with($path, '/view') && !str_contains($parse_html($html)->query('//main')->item(0)?->textContent ?? '', 'Archive controls body fixture')) {
            throw new RuntimeException("Archived revision content is hidden for $role at $path.");
          }
        }
      }
    }
  }
}
finally {
  foreach ($aliases as $alias) {
    $alias->delete();
  }
  foreach ($nodes as $node) {
    $node->delete();
  }
  foreach ($users as $user) {
    if (!$user->isNew()) {
      $user->delete();
    }
  }
}
echo "Authenticated and anonymous archive controls, revisions and cache isolation checks passed\n";
