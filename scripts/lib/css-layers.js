'use strict';
/*
 * Единственный список активных CSS-слоёв в порядке подключения.
 * Источник истины — design-code.json (pageLayers): новый слой нельзя
 * добавить только в разметку или только в проверки.
 */
const code = require('../../design-code.json');

const LAYERS = [...new Set(Object.values(code.pageLayers))];

module.exports = { LAYERS };
