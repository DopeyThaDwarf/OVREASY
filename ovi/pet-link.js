// PetLink - lets this app's pet meet Glyph (James's desktop pet).
// Drop this file into the app and call PetLink({...}) once the pet exists. It tells Glyph where the pet is on screen
// every couple of seconds, and hands the pet anything Glyph says to it or asks it to do. If Glyph isn't running, nothing happens.
//
//   PetLink({
//     id: 'fred',                       // short, unique, letters/numbers/dashes
//     name: 'Fred',                     // what Glyph calls him
//     kind: 'foreman',                  // one or two words Glyph can joke about
//     feels: 'rival',                   // optional: this pet can't stand Glyph. Glyph pesters it, and it attacks when he gets close
//     getRect: () => petElement.getBoundingClientRect(),          // where the pet is in the page right now
//     getPlats: () => [{ x1, x2, y }],  // optional: the tops of the cards the pet can stand on (page positions). Glyph can then stand on them too
//     say: (text, from) => showBubble(text),                      // show a line in the pet's own speech bubble
//     act: what => { /* 'wave' | 'boop' | 'dance' | 'gift' | 'jump' | 'annoyed' | 'hit' | 'pat' | 'attack' : play a matching reaction */ }
//   });
(function (root) {
  root.PetLink = function (o) {
    let port = 47613, misses = 0;
    async function tick() {
      try {
        const r = o.getRect(), frameX = (root.outerWidth - root.innerWidth) / 2, frameY = root.outerHeight - root.innerHeight - frameX;
        const res = await fetch('http://127.0.0.1:' + port + '/pets', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ id: o.id, name: o.name, kind: o.kind || '', feels: o.feels || '', wants: o.wants || '', app: document.title, x: root.screenX + frameX + r.left, y: root.screenY + frameY + r.top, w: r.width, h: r.height, visible: !document.hidden && r.width > 0, plats: o.getPlats ? (o.getPlats() || []).filter(p => p.x2 - p.x1 > 60).sort((p, q) => (q.x2 - q.x1) - (p.x2 - p.x1)).slice(0, 24).map(p => [Math.round(root.screenX + frameX + p.x1), Math.round(root.screenX + frameX + p.x2), Math.round(root.screenY + frameY + p.y)]) : [] }) });
        const j = await res.json(); misses = 0;
        if (j.say && o.say) o.say(j.say, j.from || 'Glyph');
        if (j.do && o.act) o.act(j.do);
      } catch (e) { if (++misses % 4 === 0) port = port >= 47616 ? 47613 : port + 1; }      // Glyph closed, or on the next port up
    }
    const timer = setInterval(tick, 2500); tick();
    // link.want('pat') : the pet is asking its owner for a pat (show "Pat me?" yourself). Glyph may sneak over and do it instead. Clears itself after 12 s.
    return { stop: () => clearInterval(timer), want: w => { o.wants = w; tick(); setTimeout(() => { if (o.wants === w) o.wants = ''; }, 12000); } };
  };
})(window);
