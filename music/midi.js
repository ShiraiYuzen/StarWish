// Standard MIDI File type 1. Keep absolute musical positions until the last step.
// The first track holds the conductor's tempo map. Instruments use tracks 1–5.
function christmasMidi(score) {
  'use strict';
  const resolution = 960;
  const end = Math.round(score.beats * resolution);
  const tick = beat => Math.max(0, Math.round(beat * resolution));
  const ascii = name => Array.from(new TextEncoder().encode(name));
  const u16 = n => [(n >>> 8) & 255, n & 255];
  const u32 = n => [...u16(n >>> 16), ...u16(n)];
  const chunk = (name, data) => [...ascii(name), ...u32(data.length), ...data];
  function variable(n) {
    const bytes = [n & 127];
    while ((n >>>= 7)) bytes.unshift((n & 127) | 128);
    return bytes;
  }
  const meta = (type, bytes) => [0xff, type, ...variable(bytes.length), ...bytes];
  function track(title, fill) {
    const events = [];
    const at = (time, data, priority = 0) => events.push({time, data, priority});
    at(0, meta(3, ascii(title)), -10);
    fill(at);
    events.sort((a,b) => a.time - b.time || a.priority - b.priority);
    const data = [];
    let last = 0;
    for (const event of events) {
      data.push(...variable(event.time - last), ...event.data);
      last = event.time;
    }
    data.push(...variable(Math.max(0, end - last)), ...meta(47, []));
    return chunk('MTrk', data);
  }
  const tracks = [track('Star Wish - Christmas Medley', at => {
    at(0, meta(88, [3,2,24,8])); // 3/4 with a quarter-note click
    at(0, meta(89, [0,0]));      // C major
    for (const bar of score.bars) {
      if (!(bar.bpm > 3.6 && bar.bpm < 1000)) throw Error('Tempo out of range');
      at(tick(bar.beat), meta(81, u32(Math.round(60000000 / bar.bpm)).slice(1)));
    }
    for (const mark of score.markers) at(tick(mark.beat), meta(6, ascii(mark.title)));
  })];
  // GM program, volume and pan. Keep one MIDI channel for each named instrument.
  const programs = [[0,94,65],[8,82,77],[46,83,48],[48,68,63],[32,79,59]];
  score.parts.forEach((title, part) => {
    const [program,volume,pan] = programs[part];
    tracks.push(track(title, at => {
      at(0, [0xc0 | part, program], -8);
      at(0, [0xb0 | part, 7, volume], -7);
      at(0, [0xb0 | part, 10, pan], -6);
      at(0, [0xb0 | part, 91, 36], -5);
      const keys = new Map();
      for (const note of score.notes) {
        if (note.part !== part) continue;
        const pitch = note.pitch, start = tick(note.beat);
        if (!Number.isInteger(pitch) || pitch < 0 || pitch > 127 || start >= end) {
          throw Error('Invalid MIDI note at beat ' + note.beat);
        }
        const velocity = Math.max(1, Math.min(127, Math.round(112 * note.v + 7)));
        // Repeated keys must release before re-striking in a DAW. Notes landing
        // almost together on the same key become one unison with the larger velocity.
        const prior = keys.get(pitch);
        const stop = Math.min(end, Math.max(start + 1, tick(note.beat + note.length)));
        if (prior && start - prior.start < 30) {
          prior.velocity = Math.max(prior.velocity, velocity);
          prior.stop = Math.max(prior.stop, stop);
          continue;
        }
        if (prior) { prior.stop = Math.min(start - 1, prior.stop); emit(prior); }
        keys.set(pitch, {pitch, start, stop, velocity});
      }
      function emit(n) {
        at(n.start,[0x90 | part, n.pitch, n.velocity], 2);
        at(n.stop,[0x80 | part, n.pitch, 0], 1);
      }
      for (const note of keys.values()) emit(note);
    }));
  });
  return new Uint8Array([...chunk('MThd', [...u16(1), ...u16(tracks.length), ...u16(resolution)]),
                         ...tracks.flat()]);
}
if (typeof module === 'object' && module.exports) module.exports = christmasMidi;
