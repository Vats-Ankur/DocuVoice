import { create } from 'zustand';
import { defaults, type Preferences } from './types';
interface UiState { preferences:Preferences; settingsOpen:boolean; setPreferences:(p:Partial<Preferences>)=>void; setSettingsOpen:(v:boolean)=>void; }
export const useUi=create<UiState>(set=>({preferences:defaults,settingsOpen:false,setPreferences:p=>set(s=>({preferences:{...s.preferences,...p}})),setSettingsOpen:v=>set({settingsOpen:v})}));
