import React from 'react';
import {createRoot} from 'react-dom/client';
import {CommunicationPanel} from './CommunicationPanel';
import './page.css';

createRoot(document.getElementById('root')!).render(<CommunicationPanel/>);
