/** @jsxImportSource @octane-xplat/jsx/dom */
import { createRoot } from 'octane'
import { IntlProbe } from './IntlProbe.tsrx'
import '@octane-xplat/ui/theme/tokens.css'
import './style.css'

createRoot(document.getElementById('root')!).render(IntlProbe)
