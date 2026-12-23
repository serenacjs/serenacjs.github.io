react + vite + tailwind. lives at https://serenacjs.github.io

installing: ```pnpm install``` 

running locally: ```npm run dev```

to put it online (builds, then pushes to the gh-pages branch): ``` npm run deploy ```

**PAGES**

- `/`: the tree, click a lantern to open a section
- `/home` and `/experience`: the classic version, get there with the toggle in the top right

**FILES ORGANIZATION**

src: actual layout and web stuff
- pages: one file per page (TreePage, HomePage, ExperiencePage)
- tree: everything drawn on the tree page
  - sections: the list of lanterns (names, positions, which experience category each one opens)
  - TreeScene / branches / Trunk / Blossom / Lantern: the tree and what hangs on it
  - GroundScene / Grass / ReadingGirl: the bottom left corner, the girl reads and looks up sometimes
  - IntroPanel: name + about me on the right
  - DetailPanel / PanelContent: what opens when you click a lantern
  - tree.css: styles for the tree page

components: templates (ie experience) / consistent elements (ie sidebar)
- ExperienceCard: individual card for each experience/project
- ExperienceSections: the collapsible sections on the experience page
- Sidebar: navigation, picture, contacts
- ViewToggle: tree / classic switch
- AuthorList: paper authors, with my name in bold
- EnlargeableImage: click a picture to see it bigger
- LinkPreview: little preview card when you hover a link

data: json files of all the text that needs constant updating
- about: intro, what i'm doing now, contact links
- experience_brief: short list on the home page
- experience_detail: full list, used by the experience page and the lanterns
- gallery: photos + captions for the gallery lantern
- updates: recent notes, not showing right now (commented out in HomePage)

public: stores all needed assets
- files: resume/cv
- icon: linkedin + github
- images/pfp: photos for the sidebar and the gallery
- images/experience: images for the experience cards
- images/previews: screenshots for the link previews
- images/reading-girl: frames for the girl's animation
- 404.html: makes links like /experience work on github pages