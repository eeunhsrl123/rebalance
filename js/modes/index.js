import pursuit from './pursuit.js';
import saccade from './saccade.js';
import vor from './vor.js';
import gazeshift from './gazeshift.js';
import optokinetic from './optokinetic.js';
import ballgame from './ballgame.js';

export const MODES = [pursuit,saccade,vor,gazeshift,optokinetic,ballgame];
export const getMode = id => MODES.find(mode => mode.id===id);
