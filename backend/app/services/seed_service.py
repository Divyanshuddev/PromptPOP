from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.prompt import Category, Prompt, PromptTag, PromptVersion, PromptVisibility, Tag
from app.models.social import Collection, CollectionPrompt, CollectionVisibility
from app.models.user import User

DEFAULT_CATEGORIES = [
    {
        "name": "Coding & Dev",
        "slug": "coding-dev",
        "description": "Architecture, debugging, refactoring, and full-stack engineering prompts.",
        "color": "#38BDF8",
        "icon": "code-2",
    },
    {
        "name": "AI Image Gen",
        "slug": "ai-image-gen",
        "description": "Y2K chrome renders, isometric pixel art, editorial photography, and Midjourney aesthetics.",
        "color": "#FF4FD8",
        "icon": "image",
    },
    {
        "name": "Productivity",
        "slug": "productivity",
        "description": "Deep work planners, meeting synthesizers, and second-brain workflows.",
        "color": "#C7FF6B",
        "icon": "zap",
    },
    {
        "name": "Marketing & Copy",
        "slug": "marketing-copy",
        "description": "Launch campaigns, landing page hooks, viral threads, and brand voice guides.",
        "color": "#8B5CF6",
        "icon": "megaphone",
    },
    {
        "name": "Writing & Story",
        "slug": "writing-story",
        "description": "Worldbuilding, cyber-noir scripts, essays, and tone transformation.",
        "color": "#DCCBFF",
        "icon": "pen-tool",
    },
    {
        "name": "Research & Study",
        "slug": "research-study",
        "description": "Paper breakdowns, Socratic tutors, exam prep, and concept visualizers.",
        "color": "#38BDF8",
        "icon": "book-open",
    },
    {
        "name": "System Prompts",
        "slug": "system-prompts",
        "description": "Battle-tested agent personas, structured JSON extractors, and guardrails.",
        "color": "#FF4FD8",
        "icon": "terminal",
    },
    {
        "name": "College & Projects",
        "slug": "college-projects",
        "description": "Hackathon pitches, capstone specs, lab reports, and presentation decks.",
        "color": "#C7FF6B",
        "icon": "graduation-cap",
    },
]


def _get_or_create_tag(db: Session, name: str) -> Tag:
    tag = db.scalar(select(Tag).where(Tag.name == name))
    if not tag:
        tag = Tag(name=name)
        db.add(tag)
        db.flush()
    return tag


def seed_initial_data(db: Session) -> None:
    """Idempotently seed default categories and initial showcase prompts if DB is empty."""
    existing_cats = db.scalar(select(func.count(Category.id))) or 0
    cat_map: dict[str, Category] = {}
    if existing_cats == 0:
        for c in DEFAULT_CATEGORIES:
            cat = Category(**c)
            db.add(cat)
            db.flush()
            cat_map[c["slug"]] = cat
    else:
        for cat in db.scalars(select(Category)).all():
            cat_map[cat.slug] = cat

    existing_users = db.scalar(select(func.count(User.id))) or 0
    if existing_users == 0:
        nova = User(
            username="novapixel",
            full_name="Nova Chen",
            email="nova@promptpop.io",
            password_hash=hash_password("PromptPop2026!"),
            bio="Retro-futurist prompt engineer building cyber-arcade UI systems & Claude agent workflows.",
            profile_image="https://api.dicebear.com/9.x/pixel-art/svg?seed=novapixel",
        )
        kai = User(
            username="kaicyber",
            full_name="Kai Takahashi",
            email="kai@promptpop.io",
            password_hash=hash_password("PromptPop2026!"),
            bio="Midjourney chrome sculptor & full-stack AI hacker. Always remixing.",
            profile_image="https://api.dicebear.com/9.x/pixel-art/svg?seed=kaicyber",
        )
        db.add_all([nova, kai])
        db.flush()

        sample_prompts = [
            {
                "owner": nova,
                "title": "Senior Architect PR Review Matrix",
                "description": "Turns any diff or code snippet into a structured security, performance, and maintainability review.",
                "content": "Act as a principal staff engineer reviewing a production pull request.\n\nAnalyze the code below across 4 dimensions:\n1. Correctness & Edge Cases\n2. Security & Auth Boundaries\n3. Time/Space Complexity & N+1 Queries\n4. Clean Abstractions & Naming\n\nOutput a prioritized checklist labeled [BLOCKER], [SUGGESTION], or [NIT], with concrete drop-in code fixes.\n\nCode:\n{{code_diff}}",
                "category_slug": "coding-dev",
                "ai_tool": "Claude",
                "tags": ["code-review", "architecture", "security", "engineering"],
                "like_count": 42,
                "copy_count": 118,
                "remix_count": 9,
            },
            {
                "owner": kai,
                "title": "Y2K Liquid Chrome 3D Sticker Pack",
                "description": "Generates glossy 2000s metallic cyber stickers with iridescent highlights and crisp isolated edges.",
                "content": "3D glossy liquid chrome sticker of {{subject}}, early 2000s Y2K cyber aesthetic, iridescent electric purple and hot pink reflections, acid green specular rim light, chunky inflatable vinyl bevel, isolated on off-white #FFF9F0 background, studio product lighting, ultra crisp --ar 1:1 --v 6.1",
                "category_slug": "ai-image-gen",
                "ai_tool": "Midjourney",
                "tags": ["y2k", "chrome", "stickers", "3d-render"],
                "like_count": 67,
                "copy_count": 204,
                "remix_count": 15,
            },
            {
                "owner": nova,
                "title": "Startup Launch Landing Copy Synthesizer",
                "description": "Crafts punchy hero headlines, value props, and CTA pairs from rough product notes.",
                "content": "You are a world-class SaaS product marketer.\n\nProduct brief: {{product_notes}}\nTarget audience: {{audience}}\n\nGenerate:\n- 5 punchy hero headlines (max 8 words each)\n- 3 subheadlines focused on measurable outcome\n- 3 contrasting CTA button pairs\n- A 3-step 'How It Works' micro-narrative\n\nTone: bold, sharp, zero buzzwords.",
                "category_slug": "marketing-copy",
                "ai_tool": "ChatGPT",
                "tags": ["saas", "copywriting", "launch", "landing-page"],
                "like_count": 31,
                "copy_count": 89,
                "remix_count": 6,
            },
            {
                "owner": kai,
                "title": "Socratic Feynman Concept Master",
                "description": "Breaks down complex math, CS, or physics papers through interactive questions and analogies.",
                "content": "Teach me {{topic}} using the Feynman technique combined with Socratic questioning.\n\nRules:\n1. Start with a vivid 3-sentence intuition using an everyday analogy.\n2. Ask me ONE check-for-understanding question before advancing.\n3. Wait for my reply, diagnose misconceptions gently, then go one layer deeper toward formal rigor.",
                "category_slug": "research-study",
                "ai_tool": "Gemini",
                "tags": ["learning", "feynman", "tutor", "study"],
                "like_count": 29,
                "copy_count": 76,
                "remix_count": 5,
            },
            {
                "owner": nova,
                "title": "Deterministic JSON Extractor System Prompt",
                "description": "Strict schema-enforcing system instruction for turning messy user notes into clean JSON.",
                "content": "SYSTEM INSTRUCTION:\nYou are a strict structured-data extraction engine.\n- Never invent facts absent from the source text.\n- Return ONLY valid JSON matching the schema below.\n- Use null for missing optional fields.\n- Include a `confidence` float (0.0 - 1.0) per extracted entity.\n\nSchema:\n{{json_schema}}\n\nInput:\n{{raw_text}}",
                "category_slug": "system-prompts",
                "ai_tool": "Claude",
                "tags": ["json", "agents", "extraction", "system-prompt"],
                "like_count": 54,
                "copy_count": 165,
                "remix_count": 12,
            },
            {
                "owner": kai,
                "title": "48-Hour Hackathon Pitch & Scope Builder",
                "description": "Turns a wild hackathon idea into an MVP architecture, demo script, and judge-winning pitch.",
                "content": "We have 48 hours to build: {{idea}}\nTeam size: {{team_size}}\nStack: {{stack}}\n\nProduce:\n1. Ruthless MVP feature cut (Must-Have vs Cut)\n2. Hour-by-hour milestone roadmap\n3. 90-second live demo script with a memorable hook\n4. Top 3 likely judge questions and sharp answers.",
                "category_slug": "college-projects",
                "ai_tool": "ChatGPT",
                "tags": ["hackathon", "mvp", "pitch", "student"],
                "like_count": 38,
                "copy_count": 94,
                "remix_count": 7,
            },
        ]

        created_prompts = []
        for item in sample_prompts:
            cat = cat_map.get(item["category_slug"])
            p = Prompt(
                title=item["title"],
                description=item["description"],
                content=item["content"],
                category_id=cat.id if cat else None,
                ai_tool=item["ai_tool"],
                visibility=PromptVisibility.PUBLIC,
                owner_id=item["owner"].id,
                like_count=item["like_count"],
                copy_count=item["copy_count"],
                remix_count=item["remix_count"],
            )
            db.add(p)
            db.flush()
            db.add(
                PromptVersion(
                    prompt_id=p.id,
                    version_number=1,
                    title=p.title,
                    description=p.description,
                    content=p.content,
                )
            )
            for tag_name in item["tags"]:
                tag = _get_or_create_tag(db, tag_name)
                db.add(PromptTag(prompt_id=p.id, tag_id=tag.id))
            created_prompts.append(p)

        showcase_col = Collection(
            name="Y2K Starter Kit",
            description="Essential public prompts for shipping AI apps and retro-futuristic visuals fast.",
            visibility=CollectionVisibility.PUBLIC,
            cover_color="#8B5CF6",
            owner_id=nova.id,
        )
        db.add(showcase_col)
        db.flush()
        for cp in created_prompts[:3]:
            db.add(CollectionPrompt(collection_id=showcase_col.id, prompt_id=cp.id, added_by_id=nova.id))

    db.commit()
