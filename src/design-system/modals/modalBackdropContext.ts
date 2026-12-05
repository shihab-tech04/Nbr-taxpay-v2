import { createContext, useContext } from 'react';

export const ModalBackdropContext = createContext(false);

export const useIsModalBackdrop = (): boolean => useContext(ModalBackdropContext);
