import { h } from './ui.js';
export function settings(app) {
  const { ui, save, audio } = app;
  return h('div', { class: 'opts' }, ui.toggle('Music', save.d.music, (v) => { save.set('music', v); audio.setMusic(v); }), ui.toggle('Sounds', save.d.sound, (v) => { save.set('sound', v); audio.setSound(v); }), ui.toggle('Calmer motion', save.d.calm, (v) => { save.set('calm', v); app.calm = v; }));
}
