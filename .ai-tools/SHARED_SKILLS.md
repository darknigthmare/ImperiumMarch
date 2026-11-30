# Shared AI skills — opt-in, compatible with existing setup

This repository keeps its project-local skills and source of truth. The optional adapters in `.agents/skills/` and `.claude/skills/` do not replace game code, engines, workflows, existing dependencies or tests.

- **3Dviz Pro Max:** use the already committed `.ai-tools/3dviz-pro-max/skill/SKILL.md` and its accompanying data. Do not add or initialize a redundant 3Dviz Git submodule.
- **GameDev Agent Skills:** optional pinned Git submodule at `.ai-tools/gamedev-skills/upstream`. If required and authorized, run `git submodule update --init .ai-tools/gamedev-skills/upstream`. Read its real router and references before using it.
- **CodeGraph:** read `.agents/skills/codegraph/SKILL.md`; install the CLI/MCP separately on the development machine if needed, and keep local indexes uncommitted. A guide is not an installation.
- **Spec Kit:** read `.agents/skills/speckit-router/SKILL.md` and use only commands already supported by the project's actual `.specify/` setup.

Keep other project-specific skills, security rules and saved-data conventions. Do not claim a tool ran merely because it appears in this index. Run real builds, tests and in-game visual reviews where required.
