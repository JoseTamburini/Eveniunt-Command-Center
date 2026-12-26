// The empty state (E1) and the Tracker's windows in look B: setup, settings (published site), settings (single file), conflict.
// Wording copied from tracker/src/app/ui.js lines 821, 844 to 847, 958, 969 to 976, 1138 and 1214.
import { entries } from './fixture.mjs';
import { esc, namesFor } from './parts.mjs';
import { MOUNTS, sectionBody } from './pages-section.mjs';
import { sheet } from './pages-options-index.mjs';

const names = namesFor(2);
const fld = (id, label, control) => '<div class="ol-fld"><label class="ol-lbl" for="' + id + '">' + esc(label) + '</label>' + control + '</div>';
const inp = (id, value, ph) => '<input id="' + id + '" type="text" value="' + esc(value) + '" placeholder="' + esc(ph) + '" autocomplete="off">';
const sel = (id, opts, on) => '<span class="ol-sel"><select id="' + id + '">' + opts.map((o) => '<option' + (o === on ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></span>';
const tabs = (list, on) => '<div class="ol-seg tr-tabs" role="group" aria-label="Tracker settings">' + list.map((t) => '<button type="button" aria-pressed="' + (t === on) + '">' + esc(t) + '</button>').join('') + '</div>';
const h3 = (t) => '<h3 class="tr-ix-h">' + esc(t) + '</h3>';
const p = (t) => '<p class="tr-facts">' + t + '</p>';

// ---- empty (E1)
const deco = Array.from({ length: 6 }, (_, k) => '<path d="M0 ' + (50 + k * 40) + ' H400" stroke="var(--rule)" stroke-width="2" stroke-dasharray="14 12" fill="none"/>').join('') +
  Array.from({ length: 8 }, (_, k) => '<rect x="' + (30 + k * 46) + '" y="30" width="26" height="26" fill="none" stroke="var(--seal)" stroke-width="3"/>').join('');
const EMPTY = '<section class="tr-empty"><div class="tr-empty-copy"><span class="ol-kick">Tracker</span><p class="tr-empty-h">No characters yet</p>' +
  '<p class="tr-empty-s">Add your characters to start tracking: here, or in the Command Center’s Settings, where you can also add each character’s free company.</p>' +
  '<ol class="tr-steps"><li>Add your characters</li><li>Choose what counts</li><li>Tick what you have</li></ol>' +
  '<div class="tr-empty-acts"><button type="button" class="ol-btn-p" id="start-setup">Set up characters</button><a class="ol-btn-q" href="../#settings">Open the Command Center’s Settings</a></div></div>' +
  '<div class="tr-deco" aria-hidden="true"><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">' + deco + '</svg></div></section>';

// ---- setup
const SETUP = p('<b>Already use it on another device?</b> Sign in to cloud sync in the Command Center’s Settings and your characters arrive by themselves. Otherwise, add them here.') +
  p('Track up to eight characters side by side. The starting class decides which city’s opening quests apply, the Grand Company which company quests. You can change all of this later in Settings.') +
  fld('nchars', 'How many characters', sel('nchars', ['1', '2', '3', '4', '5', '6', '7', '8'], '2')) +
  names.map((nm, i) => '<div class="tr-charrow">' + fld('su-n' + i, 'Character ' + (i + 1) + ' name', inp('su-n' + i, nm, 'Character ' + (i + 1))) + fld('su-c' + i, 'Starting class', sel('su-c' + i, ['Starting class…'], '')) + fld('su-g' + i, 'Grand Company', sel('su-g' + i, ['Not yet'], '')) + '</div>').join('') +
  '<div class="tr-acts"><button type="button" class="ol-btn-p" id="go">Start tracking</button><button type="button" class="ol-btn-q" id="load-backup">Load a backup or import saves instead</button></div>';

// ---- settings, published site (Q7 B, Q12 A)
const charRows = names.map((nm, i) => '<div class="tr-charrow">' + fld('st-n' + i, 'Name', inp('st-n' + i, nm, 'Character ' + (i + 1))) + fld('st-l' + i, 'Lodestone number', inp('st-l' + i, '', 'Lodestone number')) +
  fld('st-c' + i, 'Starting class', sel('st-c' + i, ['Starting class…'], '')) + fld('st-g' + i, 'Grand Company', sel('st-g' + i, ['Not yet'], '')) + '</div>').join('');
const SETTINGS = tabs(['Characters', 'Counting', 'Desktop-app import', 'Online refresh', 'About'], 'Characters') + charRows +
  '<p class="tr-facts tr-moved">Appearance, cloud sync and backups are in the Command Center\'s Settings. <a class="ol-btn-q" href="../#settings">Open the Command Center\'s Settings</a></p>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-p">Done</button></div>';

// ---- settings, single-file build (Q11 A): Import and backup as today
const SETTINGS_FILE = tabs(['Characters', 'Counting', 'Import and backup', 'Online refresh', 'Appearance', 'About'], 'Import and backup') +
  p('Your data is kept in the Command Center’s shared save on this device, which the Atelier and the coming modules also use.') +
  h3('Import from the FFXIV Completionist desktop app') + p('Choose one or more character files saved by the desktop app (JSON). You then pick which column each file goes into. Ticks and its “X” marks (does not apply to that character) are imported; anything that cannot be placed exactly is listed so you can do it by hand.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2">Choose files</button></div>' +
  h3('Backup file') + p('Everything in one file: characters, ticks, “does not apply” marks and your ✕ choices, plus the Atelier’s crafter stats and saved macros.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2" id="save-backup">Save a backup file</button><button type="button" class="ol-btn-2">Load a backup file</button></div>' +
  h3('Transfer code') + p('A pasteable code with everything in it, to move to another device without files.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2" id="make-code">Make a transfer code</button></div>' +
  '<div class="ol-fld"><label class="ol-lbl" for="code">Transfer code</label><textarea id="code" class="tr-code" rows="3" placeholder="Paste a transfer code here to load it"></textarea></div>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-q" id="copy-code">Copy</button><button type="button" class="ol-btn-q" id="read-code">Load this code</button></div>' +
  h3('Start over') + '<div class="tr-acts"><button type="button" class="ol-btn-2">Erase everything on this device</button></div>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-p">Done</button></div>';

// ---- conflict (ui.js 1138 and 1214)
const CONFLICT = p('These entries were changed differently on another device. Choose which one is right.') +
  '<div class="tr-acts"><button type="button" class="ol-btn-2">Other device is right for all</button><button type="button" class="ol-btn-2">This device is right for all</button></div>' +
  '<ul class="tr-conf">' + entries(MOUNTS).slice(0, 3).map((x, k) => '<li><span class="tr-conf-w">' + esc(names[k % 2] + ': ' + x.e.n) + '<small>Other device: done · This device: missing</small></span>' +
    '<span class="ol-seg" role="group" aria-label="' + esc('Which is right for ' + x.e.n) + '"><button type="button" aria-pressed="false">Other device</button><button type="button" aria-pressed="true">This device</button></span></li>').join('') + '</ul>' +
  '<div class="tr-acts"><button type="button" class="ol-btn-p" id="apply">Apply</button></div>';

const mounts = sectionBody({ names, pressed: 0 });
const base = { chars: 2, pressed: 0, huge: 'pct', current: 'Collections', nav: '', body: mounts };
export const PAGES = [
  { file: 'empty.html', name: 'empty', title: 'No characters yet', chars: 0, pressed: 0, huge: 'none', current: '', nav: '', body: EMPTY },
  { file: 'setup.html', name: 'setup', title: 'Welcome', chars: 0, pressed: 0, huge: 'none', current: '', nav: '', body: EMPTY, sheet: sheet('tr-su-t', 'Welcome to the Eveniunt Tracker', SETUP) },
  { ...base, file: 'settings.html', name: 'settings', title: 'Tracker settings', sheet: sheet('tr-st-t', 'Tracker settings', SETTINGS) },
  { ...base, file: 'settings-file.html', name: 'settings-file', title: 'Tracker settings, single file', sheet: sheet('tr-sf-t', 'Tracker settings', SETTINGS_FILE) },
  { ...base, file: 'conflict.html', name: 'conflict', title: 'Your devices disagree', sheet: sheet('tr-cf-t', 'Your devices disagree', CONFLICT) },
];
