<?php

/**
 * @file
 * Checks archive notices without saving nodes or configuration.
 */

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Render\RenderContext;
use Drupal\Core\Routing\RouteMatch;
use Drupal\Core\Template\Attribute;
use Drupal\node\Entity\Node;
use Symfony\Component\HttpFoundation\Request;

$theme_path = Drupal::service('extension.list.theme')->getPath('ipam');
require_once DRUPAL_ROOT . '/' . $theme_path . '/ipam.theme';
$container = Drupal::getContainer();
$previous = $container->get('current_route_match');
$request_stack = Drupal::requestStack();
$active = Node::create([
  'type' => 'article', 'title' => 'Active article', 'field_manual' => 'design', 'field_deleted' => '0',
]);
$archived = Node::create([
  'type' => 'article', 'title' => 'Archived article', 'field_manual' => 'design', 'field_deleted' => '1',
]);
$archived->addCacheTags(['archive_test:node']);
try {
  foreach ([
    ['entity.node.canonical', '/node/42', $archived, NULL, TRUE],
    ['entity.node.canonical', '/design/archived', $archived, NULL, TRUE],
    ['entity.node.canonical', '/node/42', $active, NULL, FALSE],
    ['entity.node.revision', '/node/42/revisions/11/view', $archived, $active, FALSE],
    ['entity.node.revision', '/node/42/revisions/12/view', $archived, $archived, FALSE],
    ['entity.node.revision', '/node/42/revisions/11/view', $active, $archived, FALSE],
    ['entity.node.version_history', '/node/42/revisions', $archived, NULL, FALSE],
    ['entity.node.edit_form', '/node/42/edit', $archived, NULL, FALSE],
  ] as [$route_name, $path, $node, $revision, $notice]) {
    $request_stack->push(Request::create('http://localhost' . $path));
    $route = $container->get('router.route_provider')->getRouteByName($route_name);
    $container->set('current_route_match', new RouteMatch($route_name, $route, [
      'node' => $node,
      'node_revision' => $revision,
    ]));
    try {
      // Use renamed blocks to test that archive handling uses plugin IDs.
      $content = [
        '#cache' => ['tags' => ['archive_test:region'], 'contexts' => ['url.path']],
        'renamed_tasks' => [
          '#markup' => '<nav>Editorial controls</nav>',
          '#cache' => ['tags' => ['archive_test:tasks'], 'contexts' => ['user.permissions']],
        ],
        'renamed_main' => [
          '#plugin_id' => 'system_main_block',
          '#markup' => '<p>Requested page content</p>',
          '#cache' => ['tags' => ['archive_test:main'], 'max-age' => 300],
        ],
        'renamed_title' => [
          '#plugin_id' => 'page_title_block',
          '#markup' => '<h1>Requested page title</h1>',
          '#cache' => ['tags' => ['archive_test:title']],
        ],
        'other_block' => ['#markup' => '<p>Other placed block</p>'],
        'restricted_block' => [
          '#markup' => '<p>Restricted controls</p>',
          '#access' => AccessResult::forbidden()->addCacheContexts(['user.roles']),
        ],
      ];
      $variables = ['page' => ['content' => $content]];
      ipam_preprocess_page($variables);
      if ($variables['deleted'] !== $notice) {
        throw new RuntimeException("Incorrect archive notice state for $route_name at $path.");
      }
      $variables += [
        'directory' => $theme_path,
        'content_attributes' => new Attribute(),
      ];

      // Canonical nodes also use the generic template when no manual is known.
      $templates = [
        'page.html.twig', 'page--design.html.twig', 'page--patent.html.twig',
        'page--pbr.html.twig', 'page--trademark.html.twig',
      ];
      foreach ($templates as $template) {
        $context = new RenderContext();
        $html = $container->get('renderer')->executeInRenderContext($context, static function () use ($container, $theme_path, $template, $variables) {
          return $container->get('twig')->load($theme_path . '/templates/layout/' . $template)->renderBlock('content', $variables);
        });
        if (
          str_contains($html, 'This page has been archived.') !== $notice ||
          str_contains($html, '<p>Requested page content</p>') === $notice
        ) {
          throw new RuntimeException("Incorrect archive notice or content in $template for $route_name at $path.");
        }
        if (
          substr_count($html, '<nav>Editorial controls</nav>') !== 1 ||
          substr_count($html, '<p>Other placed block</p>') !== 1 ||
          str_contains($html, 'Restricted controls') ||
          substr_count($html, '<h1') !== 1 ||
          str_contains($html, 'Requested page title') === $notice
        ) {
          throw new RuntimeException("Missing, duplicated or unauthorized controls/title in $template for $route_name at $path.");
        }
        $metadata = $context->pop();
        if (
          array_diff(['archive_test:region', 'archive_test:tasks', 'archive_test:main', 'archive_test:title'], $metadata->getCacheTags()) ||
          array_diff(['url.path', 'user.permissions', 'user.roles'], $metadata->getCacheContexts()) ||
          $metadata->getCacheMaxAge() !== 300 ||
          ($notice && !in_array('archive_test:node', $metadata->getCacheTags(), TRUE))
        ) {
          throw new RuntimeException("Lost archive content/cache metadata in $template for $route_name at $path.");
        }
      }

      // Drupal falls back to controller content without a main-content block.
      $fallback = ['page' => ['content' => [
        'system_main' => $content['renamed_main'],
        'renamed_tasks' => $content['renamed_tasks'],
      ]]];
      unset($fallback['page']['content']['system_main']['#plugin_id']);
      ipam_preprocess_page($fallback);
      if (
        isset($fallback['page']['content']['system_main']) === $notice ||
        $fallback['page']['content']['renamed_tasks'] !== $content['renamed_tasks']
      ) {
        throw new RuntimeException("Incorrect fallback content or controls for $route_name at $path.");
      }
      if (!$notice && $variables['page']['content'] !== $content) {
        throw new RuntimeException("Active/revision content was changed for $route_name at $path.");
      }
    }
    finally {
      $request_stack->pop();
    }
  }
}
finally {
  $container->set('current_route_match', $previous);
}
echo "Canonical archive notices, controls, cache and revision/editor content checks passed\n";
