<?php

/**
 * @file
 * Checks block/page rendering without unrelated fragment cache variation.
 */

use Drupal\block\Entity\Block;
use Drupal\Core\Render\BubbleableMetadata;

$container = Drupal::getContainer();
$manager = $container->get('theme.manager');
$previous_theme = $manager->getActiveTheme();

// Select IPAM explicitly because this Drush render has no page route.
$manager->setActiveTheme($container->get('theme.initialization')->getActiveThemeByName('ipam'));
$renderer = $container->get('renderer');
$render_with_cache_metadata = static function (array $build) use ($renderer): array {
  // Exercise preprocessing instead of reusing previously rendered fragments.
  unset($build['#cache']['keys']);
  $html = (string) $renderer->renderInIsolation($build);
  return [
    'html' => $html,
    'cache_metadata' => BubbleableMetadata::createFromRenderArray($build),
  ];
};
try {
  // A block rendered from Twig may have no ID or no saved placement.
  foreach ([[], ['id' => 'ipam_missing_test_block']] as $configuration) {
    $build = $container->get('twig_tweak.block_view_builder')->build('system_powered_by_block', $configuration);
    ['html' => $html] = $render_with_cache_metadata($build);
    if (!str_contains($html, 'https://www.drupal.org') || !str_contains($html, '<div')) {
      throw new RuntimeException('Runtime blocks must render with or without saved placements.');
    }
  }

  // Keep the saved block's cache tags so placement changes refresh it.
  $block = Block::load('ipam_powered');
  if (!$block) {
    throw new RuntimeException('The disposable site must include the saved IPAM powered-by block.');
  }
  ['html' => $html, 'cache_metadata' => $metadata] = $render_with_cache_metadata($container->get('entity_type.manager')->getViewBuilder('block')->view($block));
  if (
    !str_contains($html, 'https://www.drupal.org') ||
    array_diff($block->getCacheTags(), $metadata->getCacheTags())
  ) {
    throw new RuntimeException('Saved blocks must retain their content and configuration cache tags.');
  }

  // The homepage is full width. Search still needs the container class.
  foreach (['/' => FALSE, '/design/search' => TRUE] as $path => $container_expected) {
    $response = Drupal::httpClient()->get('http://php' . $path, ['http_errors' => FALSE, 'timeout' => 15]);
    $document = new DOMDocument();
    @$document->loadHTML((string) $response->getBody());

    // Check layout on the wrapper around the main landmark.
    $wrapper = (new DOMXPath($document))->query('//*[@id="main-content"]/ancestor::*[@id="main-wrapper"][1]')->item(0);
    $classes = preg_split('/\s+/', $wrapper?->getAttribute('class') ?? '');
    if ($response->getStatusCode() !== 200 || !$wrapper || in_array('container', $classes, TRUE) !== $container_expected) {
      throw new RuntimeException("Front-page layout distinction was lost at $path.");
    }
  }

  // Check that ordinary lists do not vary by the front-page flag.
  $list = ['#theme' => 'item_list', '#items' => ['Cache-neutral fragment']];
  ['html' => $html, 'cache_metadata' => $metadata] = $render_with_cache_metadata($list);
  if (
    !str_contains($html, 'Cache-neutral fragment') ||
    in_array('url.path.is_front', $metadata->getCacheContexts(), TRUE)
  ) {
    throw new RuntimeException('Unrelated rendered fragments must not vary by the front-page flag.');
  }
}
finally {
  $manager->setActiveTheme($previous_theme);
}
echo "Runtime/saved blocks, page layouts and fragment cache contexts passed\n";
