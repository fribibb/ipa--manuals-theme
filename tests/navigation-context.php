<?php

/**
 * @file
 * Checks manual template selection without saving nodes or configuration.
 */

use Drupal\Core\Render\Markup;
use Drupal\Core\Render\RenderContext;
use Drupal\Core\Routing\RouteMatch;
use Drupal\Core\Template\Attribute;
use Drupal\Core\GeneratedUrl;
use Drupal\Core\Url;
use Drupal\node\Entity\Node;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Route;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

$theme_path = Drupal::service('extension.list.theme')->getPath('ipam');
require_once DRUPAL_ROOT . '/' . $theme_path . '/ipam.theme';
$container = Drupal::getContainer();
$previous = $container->get('current_route_match');
$request_stack = Drupal::requestStack();
$names = [
  'design' => "Designs Examiners' Manual of Practice and Procedure",
  'patent' => 'Patent Manual of Practice and Procedure',
  'pbr' => "Plant breeder's rights (PBR) Manual of Practice and Procedure",
  'trademark' => 'Trade Marks Manual of Practice and Procedure',
];
$check = static function ($path, $route, $node, $manual, $exception = NULL) use ($container, $request_stack, $names) {
  // Set the URL and route separately to model aliases and numeric URLs.
  $request = Request::create('http://localhost' . $path);
  if ($exception) {
    $request->attributes->set('exception', $exception);
  }
  $request_stack->push($request);
  $fixture_route = new Route($node ? '/node/{node}' : $path);
  $container->set('current_route_match', new RouteMatch($route, $fixture_route, ['node' => $node]));
  try {
    $suggestions = [];
    ipam_theme_suggestions_page_alter($suggestions, []);
    $manual_suggestions = array_values(array_intersect($suggestions, array_map(
      static fn ($key) => 'page__' . $key, array_keys($names)
    )));
    if ($manual_suggestions !== ($manual ? ['page__' . $manual] : [])) {
      throw new RuntimeException(sprintf(
        'Incorrect manual template for %s at %s: expected manual %s, suggestions %s.',
        $route, $path, json_encode($manual), json_encode($suggestions)
      ));
    }
    $variables = ['page' => ['content' => ['fixture' => ['#markup' => '<p>Existing page content</p>']]]];
    ipam_preprocess_page($variables);
    if ($variables['manual_root'] !== ($manual ? '/' . $manual : '/') ||
        $variables['manual_name'] !== ($names[$manual] ?? 'Manual of Practice and Procedure')) {
      throw new RuntimeException("Incorrect manual header/search context at $path.");
    }
    ipam_preprocess_html($variables);
    if ($manual) {
      if ($variables['ipam_class'] !== 'manual-' . $manual) {
        throw new RuntimeException("Incorrect manual body class at $path.");
      }
    }
    if (($route !== 'entity.node.canonical' || !$manual || $node?->isNew()) && isset($variables['#attached']['drupalSettings']['ipam']['navigationPath'])) {
      throw new RuntimeException("Unexpected canonical navigation path at $path.");
    }
    return $variables;
  }
  finally {
    $request_stack->pop();
  }
};
try {
  foreach (array_keys($names) as $manual) {
    $article = Node::create(['type' => 'article', 'title' => 'Navigation fixture', 'field_manual' => $manual]);
    foreach (['/' . $manual, '/' . $manual . '/search', '/' . $manual . '/not-a-page'] as $path) {
      $check($path, 'view.manual.page', NULL, $manual);
    }
    $check('/' . $manual . '/deep/article', 'entity.node.canonical', $article, $manual);
    $check('/node/42', 'entity.node.canonical', $article, $manual);
    $check('/outside-prefix-alias', 'entity.node.canonical', $article, $manual);
    $check('/node/42/edit', 'entity.node.edit_form', $article, '');
    $check('/node/42/revisions', 'entity.node.version_history', $article, '');

    // Manual URLs cover basic pages and take priority over fields.
    $check('/' . $manual . '/information', 'entity.node.canonical', Node::create(['type' => 'page']), $manual);
    $check('/' . $manual . '/deep/article', 'entity.node.canonical', Node::create([
      'type' => 'article', 'field_manual' => $manual === 'patent' ? 'design' : 'patent',
    ]), $manual);
  }

  // A 404 route name alone does not tell us which error Drupal handled.
  foreach (array_keys($names) as $manual) {
    foreach ([
      NULL,
      new RuntimeException('Other error'),
      new HttpException(401),
      new HttpException(403),
      new NotFoundHttpException(),
    ] as $exception) {
      $variables = $check('/' . $manual . '/not-a-page', 'system.404', NULL, $manual, $exception);
      $content = $variables['page']['content'];
      $html = (string) Drupal::service('renderer')->renderInIsolation($content);
      $not_found = $exception instanceof NotFoundHttpException;
      if (str_contains($html, '<h1>Page not found</h1>') !== $not_found ||
          str_contains($html, 'Requested page not found') !== $not_found ||
          !str_contains($html, 'Existing page content')) {
        throw new RuntimeException("Missing-page guidance must match only a real manual 404 at /$manual.");
      }
    }
  }

  // The configured /404 node has no body; authored error pages keep theirs.
  foreach ([
    ['entity.node.canonical', Node::create(['type' => 'page']), TRUE],
    ['entity.node.canonical', Node::create(['type' => 'page', 'body' => 'Custom error guidance']), FALSE],
    ['view.custom_404.page', NULL, FALSE],
  ] as [$route, $error_page, $fallback]) {
    $variables = $check('/design/custom-error', $route, $error_page, 'design', new NotFoundHttpException());
    $content = $variables['page']['content'];
    $html = (string) Drupal::service('renderer')->renderInIsolation($content);
    if (str_contains($html, '<h1>Page not found</h1>') !== $fallback) {
      throw new RuntimeException('Only empty custom error nodes need the fallback guidance.');
    }
  }
  $variables = $check('/not-a-page', 'system.404', NULL, '', new NotFoundHttpException());
  if (count($variables['page']['content']) !== 1) {
    throw new RuntimeException('Generic 404 content remains owned by its page template.');
  }

  $check('/user/login', 'user.login', NULL, '');
  $check('/user/password', 'user.pass', NULL, '');
  $check('/node/42', 'entity.node.canonical', Node::create(['type' => 'page']), '');
  foreach (['', 'unrecognised', '../patent'] as $manual) {
    $check('/node/42', 'entity.node.canonical', Node::create(['type' => 'article', 'field_manual' => $manual]), '');
  }

  // Model a persisted node and generated URL without writing either to storage.
  $node = new class([], 'node', 'article') extends Node {

    /**
     * The canonical URL returned by this fixture.
     *
     * @var string
     */
    public string $navigationUrl = '';

    /**
     * {@inheritdoc}
     */
    public function toUrl($rel = NULL, array $options = []) {
      return new class($this->navigationUrl) extends Url {

        /**
         * Constructs a generated URL fixture.
         *
         * @param string $navigationUrl
         *   The canonical URL to return.
         */
        public function __construct(private string $navigationUrl) {
          parent::__construct('entity.node.canonical', ['node' => 42]);
        }

        /**
         * {@inheritdoc}
         */
        public function toString($collect_bubbleable_metadata = FALSE) {
          if ($this->getOption('absolute') !== FALSE || !$collect_bubbleable_metadata) {
            throw new RuntimeException('Navigation URLs must be relative and retain cache metadata.');
          }
          return (new GeneratedUrl())
            ->setGeneratedUrl($this->navigationUrl)
            ->setCacheTags(['ipam:test-alias'])
            ->setCacheContexts(['languages:language_url']);
        }

      };
    }

  };
  $node->set('type', 'article')->set('nid', 42)->set('field_manual', 'design');

  // Try both usable aliases and paths the browser must never receive.
  foreach ([
    ['/design/alias?query=discard#fragment', '/design/alias'],
    ['/design/an%20alias', '/design/an%20alias'],
    ['//other.example/design/alias', NULL],
    ['https://other.example/design/alias', NULL],
    ['https:/design/alias', NULL],
    ['design/alias', NULL],
    ['/design/../patent', NULL],
    ['/design/%2e%2e/patent', NULL],
    ['/%2fother.example/design', NULL],
    ['/design\\alias', NULL],
    ['/design/%0aalias', NULL],
  ] as [$url, $expected]) {
    $node->navigationUrl = $url;
    $variables = $check('/node/42', 'entity.node.canonical', $node, 'design');
    if (($variables['#attached']['drupalSettings']['ipam']['navigationPath'] ?? NULL) !== $expected) {
      throw new RuntimeException("Unsafe or incorrect canonical navigation path from $url.");
    }

    // Check the alias cache tags and URL language context.
    if ($expected !== NULL) {
      foreach (['node:42', 'ipam:test-alias', 'route_match', 'config:ipam.settings'] as $tag) {
        if (!in_array($tag, $variables['#cache']['tags'] ?? [], TRUE)) {
          throw new RuntimeException("Navigation path lost the $tag cache tag.");
        }
      }
      if (!in_array('languages:language_url', $variables['#cache']['contexts'] ?? [], TRUE)) {
        throw new RuntimeException('Navigation path lost URL cache contexts.');
      }
    }
  }
  $node->navigationUrl = '/design/alias';
  $check('/node/42/edit', 'entity.node.edit_form', $node, '');
  $variables = $check('/design/existing-alias', 'entity.node.canonical', $node, 'design');
  if (isset($variables['#attached']['drupalSettings']['ipam']['navigationPath'])) {
    throw new RuntimeException('Existing manual aliases must keep their current-path navigation matching.');
  }

  $html = Drupal::service('renderer')->executeInRenderContext(new RenderContext(), static function () use ($theme_path) {
    return Drupal::service('twig')->load($theme_path . '/templates/layout/page.html.twig')->renderBlock('content', [
      'directory' => $theme_path,
      'content_attributes' => new Attribute(),
      'page' => ['content' => Markup::create('<p>Readable generic content</p>')],
      'manual_root' => '/',
    ]);
  });
  if (!str_contains($html, '<p>Readable generic content</p>') || str_contains($html, 'nested-nav') || str_contains($html, 'PatentExaminersManual')) {
    throw new RuntimeException('Generic pages must show content without the prototype manual sidebar.');
  }
  $node->set('title', 'Archived generic fixture')->set('field_deleted', '1');
  $archived_html = Drupal::service('renderer')->executeInRenderContext(new RenderContext(), static function () use ($theme_path) {
    $variables = [
      'directory' => $theme_path,
      'content_attributes' => new Attribute(),
      'page' => ['content' => ['main' => [
        '#plugin_id' => 'system_main_block',
        '#markup' => '<p>Hidden archived guidance</p>',
      ]]],
    ];
    ipam_preprocess_page($variables);
    return Drupal::service('twig')->load($theme_path . '/templates/layout/page.html.twig')->renderBlock('content', $variables);
  });
  if (!str_contains($archived_html, 'This page has been archived.') || str_contains($archived_html, 'Hidden archived guidance')) {
    throw new RuntimeException('The default template must hide archived guidance behind its notice.');
  }
}
finally {
  $container->set('current_route_match', $previous);
}
echo "All four manual URL, canonical node, generic and editor navigation contexts passed\n";
