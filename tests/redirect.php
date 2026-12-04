<?php

/**
 * @file
 * Run with Drush php:script against a disposable Drupal site.
 */

use Drupal\Core\Form\EnforcedResponseException;
use Symfony\Component\HttpFoundation\Request;

require_once DRUPAL_ROOT . '/' . \Drupal::service('extension.list.theme')->getPath('ipam') . '/ipam.theme';
$stack = \Drupal::requestStack();
$origin = \Drupal::request()->getSchemeAndHttpHost();

// Cover a lowercase path, a mixed-case path with raw query values, and a POST.
$cases = [
  ['GET', '/patent/search?keys=IP%20Australia', FALSE],
  ['GET', '/PATENT?token=AbC%2FD%2BE&x=A&x=B', TRUE],
  ['POST', '/PATENT', FALSE],
];
foreach ($cases as [$method, $uri, $redirect]) {
  $stack->push(Request::create($origin . $uri, $method));
  $caught = FALSE;
  try {
    $variables = [];
    ipam_preprocess_html($variables);
  }
  catch (EnforcedResponseException $exception) {
    $caught = TRUE;

    // Drupal must not cache redirects that can share a normalized query key.
    if ($exception->getResponse()->getCacheableMetadata()->getCacheMaxAge() !== 0) {
      throw new RuntimeException('Raw-query redirects must not enter normalized response caches.');
    }
    if (!$redirect || $exception->getResponse()->getStatusCode() !== 301 || $exception->getResponse()->getTargetUrl() !== $origin . '/patent?token=AbC%2FD%2BE&x=A&x=B') {
      throw new RuntimeException('Unexpected path redirect.');
    }
  }
  finally {
    $stack->pop();
  }
  if ($caught !== $redirect) {
    throw new RuntimeException('Only mixed-case safe request paths should redirect.');
  }
}
echo "Redirect checks passed\n";
