## What it does

`principle-subtract-before-you-add` requires deleting dead code, collapsing pass-through wrappers, and simplifying existing abstractions before introducing new modules, layers, or flags.

## When to reach for it

Model-invoked before `/architect` sketches or `/implement` slices on non-trivial changes.

## Common questions

**Why subtract before adding?**

Adding new abstractions on top of dead paths or shallow wrappers compounds complexity and causes future agents to copy the wrong patterns.

**Does this mean deleting code blindly?**

No. Delete unused paths and pass-through wrappers that fail the deletion test while keeping real seams intact.

## It's working if

- Dead paths and redundant wrappers are removed before new capabilities are added.
- The public surface area stays the same or shrinks after the change.
