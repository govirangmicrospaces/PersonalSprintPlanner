# Personal Sprint Planner

A minimalist, client-side sprint planning app for freelancers, solo developers, and students—bringing Agile discipline to personal work!

## Features
- Input available hours for your sprint (week)
- Add tasks with estimated effort and priority
- "Load Sprint" to auto-stack tasks until capacity is filled
- Visual burn-down chart: manual daily updates
- Track completed tasks and backlog
- Light/dark theme and mobile ready
- No backend: data stays in browser (future: IndexedDB)
- Instant feedback, accessible UI, and secure (input sanitization, CSP headers)

## Usage

1. **Set Your Available Hours**
   - Use presets (20h, 40h) or input custom hours (1-168).
2. **Add Tasks**
   - Click "+ Add Task". Each needs name, hours, priority. Optionally add notes.
3. **Load Your Sprint**
   - Click "🚀 Load Sprint". App fills sprint with highest-priority tasks first, up to your hours.
4. **View Summary**
   - See tasks loaded, hours committed, utilization. Remaining tasks go to backlog.
5. **Track Progress**
   - Mark tasks complete and update the burn-down chart daily with actual hours worked.
6. **Review & Improve**
   - Adjust your next sprint based on how you performed versus planned.

## Accessibility & Security
- Fully keyboard-navigable
- All interactive icons have labels
- High contrast (WCAG AA)
- Input sanitization blocks code injection
- Data is not sent to any server

## File Structure
- `index.html` — Main UI structure
- `styles.css` — Theme and layout
- `app.js` — App logic (plain ES6, ready for minification)
- `README.md` — This guide

## Future Roadmap
- IndexedDB for persistent storage
- Sprint and velocity history
- Export/import data
- Multi-week sprint options

---

**Developed for productive solo work. Built with Inter font, open source icons, and modern color psychology.**
