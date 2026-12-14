'use client';

import React, { createContext, useContext } from 'react';

type SoundType = 'engine-rev' | 'gear-shift' | 'pit-stop' | 'click' | 'ambient' | 'scanner' | 'success' | 'error' | 'engine-start';

interface SoundContextType {
  playSound: (type: SoundType) => void;
  playRadioMessage: (text: string) => void;
}

const SoundContext = createContext<SoundContextType | undefined>(undefined);

const noopSound = (_type: SoundType) => {};
const noopRadio = (_text: string) => {};

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <SoundContext.Provider value={{ playSound: noopSound, playRadioMessage: noopRadio }}>
      {children}
    </SoundContext.Provider>
  );
};

export const useSound = () => {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error('useSound must be used within a SoundProvider');
  }
  return context;
};
