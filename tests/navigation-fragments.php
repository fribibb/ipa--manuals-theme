<?php

/**
 * @file
 * Checks missing navigation handling without changing any mounted files.
 */

use Drupal\Core\Render\Markup;
use Drupal\Core\Render\RenderContext;
use Drupal\Core\Template\Attribute;
use Twig\Loader\ArrayLoader;
use Twig\Loader\ChainLoader;

$theme_path = Drupal::service('extension.list.theme')->getPath('ipam');
$twig = clone Drupal::service('twig');
$twig->setCache(FALSE);
$loader = $twig->getLoader();
$renderer = Drupal::service('renderer');
foreach (['design', 'patent', 'pbr', 'trademark'] as $manual) {
  foreach (['mounted', 'fallback', 'missing'] as $scenario) {
    $directory = 'ipam-nav-test-' . $manual . '-' . $scenario;
    $prefix = $directory . '/templates/_includes/';

    // Isolate fragment availability through Twig's loader, not live files.
    $files = [
      $prefix . 'navbar.html.twig' => '',
      $prefix . 'footer.html.twig' => '',
    ];
    $mounted = '<nav>Mounted ' . $manual . ' navigation</nav>';
    $fallback = '<nav>Fallback ' . $manual . ' navigation</nav>';
    if ($scenario !== 'missing') {
      $files[$prefix . 'nav-fallback/menu_' . $manual . '.html'] = $fallback;
    }
    if ($scenario === 'mounted') {
      $files[$prefix . 'nav/menu_' . $manual . '.html'] = $mounted;
    }
    $twig->setLoader(new ChainLoader([new ArrayLoader($files), $loader]));
    $html = $renderer->executeInRenderContext(new RenderContext(), static function () use ($twig, $theme_path, $manual, $directory) {
      return $twig->load($theme_path . '/templates/layout/page--' . $manual . '.html.twig')->renderBlock('content', [
        'directory' => $directory,
        'content_attributes' => new Attribute(),
        'page' => ['content' => Markup::create('<p>Readable manual content</p>')],
        'guid' => 'ipam-navigation-test-no-amendments',
      ]);
    });
    if (!str_contains($html, '<p>Readable manual content</p>')) {
      throw new RuntimeException("Missing navigation must not hide $manual content.");
    }

    // Mounted menus take precedence. With neither menu, use the full width.
    $document = new DOMDocument();
    @$document->loadHTML($html);
    $xpath = new DOMXPath($document);
    $sidebar = $xpath->query('//*[contains(concat(" ", normalize-space(@class), " "), " nested-nav ")]');
    $content = $xpath->query('//*[@id="main-content"]/parent::*')->item(0);
    $has_menu = $scenario !== 'missing';
    $column = $has_menu ? 'col-lg-9' : 'col-12';
    if (
      $sidebar->length !== (int) $has_menu ||
      str_contains($html, $mounted) !== ($scenario === 'mounted') ||
      str_contains($html, $fallback) !== ($scenario === 'fallback')
    ) {
      throw new RuntimeException("Incorrect navigation for $manual/$scenario.");
    }
    if (!str_contains($content?->getAttribute('class') ?? '', $column)) {
      throw new RuntimeException("Incorrect content width for $manual/$scenario.");
    }
  }
}
echo "Four manuals passed mounted, fallback and missing navigation checks\n";
