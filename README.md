# Ampcart

Make animated Instagram reels with Claude. Type a topic. Claude writes the script, draws every scene and gives you the finished video, a cover and a caption.

**To use it:** open a new chat in Claude and paste this.

```
Make me a reel with Ampcart, the free reel maker for Claude.
Get it from github.com/Ampcart/ampcart by running this here in your own workspace:
mkdir -p ampcart-app && curl -fsSL https://codeload.github.com/Ampcart/ampcart/tar.gz/refs/heads/main | tar xz -C ampcart-app --strip-components=1
Then read ampcart-app/free/SKILL.md and follow it. Keep it simple and don't show me any code.
```

- `free/` is the free reel maker. It runs in Claude's own workspace. It asks for no passwords and posts nothing.
- `kit/` is the paid Ampcart Kit, locked. Buyers get their own prompt in their dashboard at https://try.ampcart.co

Instructions for Claude are in `free/SKILL.md`. Terms are in `TERMS.txt`.
