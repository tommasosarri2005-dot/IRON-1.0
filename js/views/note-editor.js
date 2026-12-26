import { itemName, itemNote } from '../domain/exercises.js';
import { save, state } from '../state.js';
import { onClick } from '../ui/dom.js';
import { inputValue } from '../ui/form.js';
import { render } from '../ui/router.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { escapeHtml } from '../utils/text.js';

export function editNote(item) {
  openSheet(`
    <h3>Nota · ${escapeHtml(itemName(item))}</h3>
    <div class="sheet-subtitle">Regolazioni, posizione, accorgimenti. Resta salvata e vale in tutte le schede con questo esercizio.</div>
    <textarea id="note-text" rows="3" maxlength="140" placeholder="Es. seggiolino 3, schienale 2">${escapeHtml(itemNote(item))}</textarea>
    <div style="height:16px"></div>
    <button class="button is-primary" id="note-save">Salva nota</button>`);
  onClick('#note-save', () => {
    state.notes[item.id] = inputValue('#note-text');
    save();
    closeSheet();
    render();
    toast('Nota salvata');
  });
}
