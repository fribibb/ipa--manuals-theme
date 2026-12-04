# Theme tests

GitHub Actions runs lint and the two standalone script tests on pull requests
to `uat`.

Run the same script tests locally with `npm test`. Run browser tests from
the Drupal checkout with `bash tests/run.sh`.

Run PHP checks from the Drupal checkout against a disposable Docker site.
The authenticated archive test uses `IPA_TEST_STACK=1` to create and delete
temporary articles, aliases and accounts.

```sh
docker compose exec -T -w /var/www/html/docroot/themes/custom/ipam \
  -e IPAM_DRUPAL_ROOT=/var/www/html -e IPA_TEST_STACK=1 php composer test
```
