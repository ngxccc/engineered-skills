---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, or uses any 'grill' trigger phrases.
category: productivity
status: stable
---

# Grilling

Interview the user relentlessly until you reach a shared understanding. Map decisions as a **design tree**.

## 1. Challenge unviable premises first

If an idea or premise is physically impossible, logically contradictory, or fundamentally unviable, attack the root premise on Round 1. State the fatal flaw, explain why it fails, and recommend killing, pivoting, or reframing before expanding child branches.

## 2. Work the frontier in rounds

The **frontier** is every decision whose prerequisites are settled. Ask the whole frontier in one round, number each question, give your recommended answer, and wait before the next round:

```
❓ **Q1** - **<question title>**: <question body, including multiple choices>

➡️ <recommended answer>
```

Word each question so "yes" accepts your recommended answer. Stress-test failure modes, hidden costs, security holes, and unstated assumptions in `➡️`.

## 3. Separate facts from decisions

Finding facts is your job, never the user's. Dispatch a fresh sub-agent for filesystem or tool lookups, and ask the rest of the frontier without blocking. Decisions belong to the user.

## Done when

- The frontier is empty, every branch of the design tree is settled, and the user confirms shared understanding.
