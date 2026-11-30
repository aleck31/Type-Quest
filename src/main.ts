import { createApp } from 'vue'
import App from './App.vue'
import { installSound } from './audio/sfx'
import { installKeyboardInput } from './game/input'
import { router } from './router'
import './styles/tokens.css'
import './styles/components.css'

installKeyboardInput()
installSound()
createApp(App).use(router).mount('#app')
