---
trigger_keywords: unslop, prose-cleanup, remove-ai-slop, rewrite-text
name: unslop
description: "Edit text, docs, specs, PR bodies, and commit messages to remove AI writing patterns. Scan for the 24 slop rules and rewrite while preserving meaning and intended tone."
category: productivity
status: stable
disable-model-invocation: true
---

# Unslop

Edit text to remove AI patterns. Scan for the patterns below, then rewrite. Preserve meaning and match the intended tone. Rule numbers are stable IDs that other skills cite. A removed rule leaves a gap.

## Scope

Audit prose, headings, code comments, and Mermaid labels or notes for slop. Preserve executable syntax, symbol identifiers, file paths, inline code tokens, and Mermaid keywords or arrows (`sequenceDiagram`, `stateDiagram-v2`, `->>`, `-->`).

1. No trailing "-ing" phrases that add no fact ("highlighting...", "ensuring...").
2. No vague attributions ("experts believe"). Name the source or delete.
3. No AI vocabulary: additionally, crucial, delve, enhance, foster, landscape, pivotal, showcase, testament, underscore, vibrant.
4. Say "is" or "has", not "serves as", "stands as", "boasts", "features".
5. No "not just X, but Y". State the point. Don't force ideas into threes.
6. One idea per sentence. Split a sentence the reader has to reread.
7. Active voice. Name the actor unless it is unknown or doesn't matter.
8. Cut adverbs or use a stronger verb. Give the number.
9. Use the plain word: "use", not "utilize" or "leverage".
10. No metaphor, aphorism, personified code, or figurative verb where a literal phrase exists.
11. Write whole sentences with their articles and verbs. Spell out arrows and abbreviations.
12. One name per thing. Repeat it.
13. No "from X to Y" unless X and Y sit on a real scale.
14. No em dashes, en dashes, or hyphens used as dashes, and no parentheses in their place. Use a period or a comma. A colon goes before a list or an example, never mid-sentence as a connector.
15. Bold sparingly: at most one short anchor per bullet (item name, key term, or total); never bold full sentences, every proper noun, or every acronym.
16. No bold label and colon that restates its line ("Performance: Performance improved..."). A bold lead-in that ends in a period and adds new detail is fine.
17. Sentence case headings. No decorative emojis. Straight quotes.
18. No chatbot phrases ("I hope this helps!", "Let me know if...").
19. No praise or agreement openers. Respond directly. Cut filler.
20. "In order to" becomes "to". Delete "it is important to note that". One hedge at most: "may".
21. No generic conclusions. State specific plans or facts.
22. No abstract metaphor nouns: substrate, wedge, vector, nexus, primitive, harness, surface, scaffolding, paradigm, ratchet, north star, flywheel. Use the concrete word.
23. Say what it does, not how it feels. Name the mechanism or the number.
24. Cut a sentence that could appear unchanged in another project's docs.
25. Prefer bullets or checklists for rules, steps, and prose descriptions. Use a Markdown table only when comparing short, fixed attributes across rows.
26. State each rule or fact once in its canonical section; delete cross-section repeats.
