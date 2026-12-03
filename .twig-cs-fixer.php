<?php

/**
 * @file
 * Twig expression and delimiter checks using the published Twig standard.
 */

use TwigCsFixer\Config\Config;
use TwigCsFixer\File\Finder;
use TwigCsFixer\Ruleset\Ruleset;
use TwigCsFixer\Rules\Whitespace\BlankEOFRule;
use TwigCsFixer\Rules\Whitespace\EmptyLinesRule;
use TwigCsFixer\Rules\Whitespace\IndentRule;
use TwigCsFixer\Rules\Whitespace\TrailingSpaceRule;
use TwigCsFixer\Standard\Twig;

// The mounted menus and their bundled snapshots are generated HTML.
// Skip the mounted directory because it can point outside the theme.
return (new Config('IPAM'))
  ->setFinder((new Finder())->in(__DIR__ . '/templates')->exclude(['_includes/nav']))
  ->setRuleset((new Ruleset())
    ->addStandard(new Twig())
    ->addRule(new IndentRule(2))
    ->addRule(new EmptyLinesRule())
    ->addRule(new TrailingSpaceRule())
    ->addRule(new BlankEOFRule()))
  ->setCacheFile(NULL);
