<?php

/**
 * @file
 * Run with Drush php:script against a disposable Drupal site.
 */

use Symfony\Component\Routing\Route;
use Drupal\Core\Routing\RouteMatch;
use Drupal\node\Entity\Node;

require_once DRUPAL_ROOT . '/' . \Drupal::service('extension.list.theme')->getPath('ipam') . '/ipam.theme';
$container = \Drupal::getContainer();
$previous = $container->get('current_route_match');

// Fail on missing-field warnings even if the returned metadata is correct.
set_error_handler(static function ($severity, $message, $file, $line) {
  throw new ErrorException($message, 0, $severity, $file, $line);
});
try {
  // Use unsaved fixtures, including a page without article fields.
  foreach ([
    ['amended_reasons', ['field_guid' => 'amendment-guid'], 'amendment-guid', FALSE],
    ['article', ['field_deleted' => '1'], NULL, TRUE],
    ['page', [], '', FALSE],
  ] as [$bundle, $fields, $guid, $deleted]) {
    $node = Node::create(['type' => $bundle, 'title' => 'Review fixture'] + $fields);
    $container->set('current_route_match', new RouteMatch(
      'entity.node.canonical', new Route('/node/{node}'), ['node' => $node]
    ));
    $variables = [];
    ipam_preprocess_page($variables);
    if ($variables['guid'] !== $guid || $variables['deleted'] !== $deleted || $variables['page_title'] !== 'Review fixture') {
      throw new RuntimeException("Incorrect theme metadata for $bundle.");
    }
  }
}
finally {
  restore_error_handler();
  $container->set('current_route_match', $previous);
}
echo "Article, amendment-reason and basic-page metadata checks passed\n";
