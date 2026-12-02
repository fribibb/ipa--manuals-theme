<?php

/**
 * @file
 * Checks settings forms, rendering and cache metadata without saving config.
 */

use Drupal\Core\Cache\MemoryBackend;
use Drupal\Core\Config\ConfigFactory;
use Drupal\Core\Config\MemoryStorage;
use Drupal\Core\Extension\ThemeSettingsProvider;
use Drupal\Core\Form\FormState;
use Drupal\Core\Template\Attribute;
use Symfony\Component\EventDispatcher\EventDispatcher;
use Symfony\Component\HttpFoundation\Request;

$container = Drupal::getContainer();
$theme_path = $container->get('extension.list.theme')->getPath('ipam');
$path = DRUPAL_ROOT . '/' . $theme_path;
require_once $path . '/ipam.theme';
$previous = $container->get(ThemeSettingsProvider::class);
$manager = $container->get('theme.manager');
$previous_theme = $manager->getActiveTheme();
$manager->setActiveTheme($container->get('theme.initialization')->getActiveThemeByName('ipam'));
Drupal::requestStack()->push(Request::create('http://localhost/design'));
set_error_handler(static function ($severity, $message, $file, $line) {
  if ($severity === E_USER_DEPRECATED || $severity === E_DEPRECATED) {
    throw new ErrorException($message, 0, $severity, $file, $line);
  }
  return FALSE;
});
try {
  foreach (['ipam_breadcrumbs_enabled', 'ipam_custom_css', 'logo.url'] as $key) {
    if (_ipam_theme_setting($key, 'ipam') !== $previous->getSetting($key, 'ipam')) {
      throw new RuntimeException("Incorrect setting resolution for $key.");
    }
  }
  foreach ([TRUE, FALSE, NULL] as $enabled) {
    $css = $enabled === NULL ? '' : 'body { --ipam-test: "custom & readable"; }';
    $data = ['ipam_custom_css' => $css];
    if ($enabled !== NULL) {
      $data['ipam_breadcrumbs_enabled'] = $enabled;
    }

    // Resolve real settings using storage confined to this process.
    $storage = new MemoryStorage();
    $storage->write('ipam.settings', $data);
    $factory = new ConfigFactory($storage, new EventDispatcher(), $container->get('config.typed'));

    // Use a fresh settings cache so each case reads its own fixture.
    $container->set(ThemeSettingsProvider::class, new ThemeSettingsProvider(
      $manager, $container->get('theme.initialization'), $container->get('theme_handler'),
      $factory, $container->get('file_url_generator'), new MemoryBackend($container->get('datetime.time'))
    ));
    $expected = $enabled ?? TRUE;
    $form = [];
    ipam_form_system_theme_settings_alter($form, new FormState());
    if ($form['ipam_breadcrumbs_enabled']['#default_value'] !== $expected || $form['ipam_custom_css']['#default_value'] !== $css) {
      throw new RuntimeException('Theme form must reflect settings and defaults.');
    }
    $variables = [];
    ipam_preprocess_html($variables);
    $libraries = $variables['#attached']['library'] ?? [];
    if (in_array('ipam/breadcrumbs', $libraries, TRUE) !== $expected) {
      throw new RuntimeException('Breadcrumb library must respect the setting.');
    }
    if (!in_array('config:ipam.settings', $variables['#cache']['tags'] ?? [], TRUE)) {
      throw new RuntimeException('Settings changes must invalidate rendered HTML.');
    }
    $html = $container->get('twig')->render($theme_path . '/templates/layout/html.html.twig', $variables + [
      'attributes' => new Attribute(), 'html_attributes' => new Attribute(),
      'head_title' => ['Settings test'],
    ]);
    if ($css !== '') {
      $position = strpos($html, '<style>' . $css . '</style>');
      if ($position === FALSE || $position < strpos($html, '<css-placeholder') || $position > strpos($html, '</head>')) {
        throw new RuntimeException('Custom CSS must render intact after library styles in the head.');
      }
    }
    elseif (str_contains($html, '<style>')) {
      throw new RuntimeException('Empty custom CSS must not emit a style element.');
    }
  }
}
finally {
  restore_error_handler();
  $container->set(ThemeSettingsProvider::class, $previous);
  $manager->setActiveTheme($previous_theme);
  Drupal::requestStack()->pop();
}
echo "Settings API, defaults, toggles, custom CSS and cache metadata checks passed\n";
