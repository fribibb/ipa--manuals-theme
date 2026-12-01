# Theme tests

GitHub Actions runs lint and the two standalone script tests on pull requests
to `uat`.

Run the same script tests locally with `npm test`. Run browser tests from
the Drupal checkout with `bash tests/run.sh`.

Run PHP checks from the Drupal checkout against a disposable Docker site.

```sh
docker compose exec -T -w /var/www/html/docroot/themes/custom/ipam \
  -e IPAM_DRUPAL_ROOT=/var/www/html php composer test
```
