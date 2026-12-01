<?php

/**
 * @file
 * Runs theme PHP checks against a local disposable Drupal checkout.
 */

// Use the supplied Drupal checkout to load the theme and modules.
$root = realpath(getenv('IPAM_DRUPAL_ROOT') ?: '');
if (!$root || !is_file($root . '/vendor/bin/drush.php') || !is_file($root . '/docroot/core/lib/Drupal.php')) {
  fwrite(STDERR, "Set IPAM_DRUPAL_ROOT to a disposable Drupal checkout (containing vendor/ and docroot/).\n");
  exit(1);
}
foreach (glob(__DIR__ . '/*.php') as $file) {
  if ($file === __FILE__) {
    continue;
  }

  // Run each script in a fresh Drupal process to isolate fixture state.
  $process = proc_open([
    PHP_BINARY, $root . '/vendor/bin/drush.php', '--root=' . $root . '/docroot',
    'php:script', $file,
  ], [STDIN, STDOUT, STDERR], $pipes, $root);
  if (!is_resource($process)) {
    throw new RuntimeException('Cannot start Drupal check: ' . basename($file));
  }
  $status = proc_close($process);
  if ($status !== 0) {
    exit($status);
  }
}
echo "All theme PHP checks passed\n";
