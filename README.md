# touchlinetales-sites

Team sites for Touchline Tales, served by GitHub Pages at https://touchlinetales.club.
Each team lives in its own folder (`/<team-slug>/`), built with `tools/package_team.py` in nayfcu9.

`/turnstile/` is Turnstile, a football ground check-in app for Sean's friends (not a team site). It is a single page; its data lives in the `ts_*` tables and `turnstile-photos` bucket of the nayfc-u9s Supabase project.

`/blog/` is plain static pages: edit `blog/<slug>/index.html`, `blog/index.html`, `blog/feed.xml` and the blog part of `sitemap.xml` by hand. The blog is for the marketing site only, never team or club folders.
