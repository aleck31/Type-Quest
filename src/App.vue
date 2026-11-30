<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppHeader from './components/AppHeader.vue'
import KeyboardNotice from './components/KeyboardNotice.vue'
import SignInGate from './components/SignInGate.vue'
import SvgSprite from './components/SvgSprite.vue'
import { requireSignIn, useAccount } from './account/auth'
import { screen } from './ui/screen'

const { account } = useAccount()
</script>

<template>
  <SvgSprite />
  <div class="screen" :class="screen.screen">
    <AppHeader />
    <KeyboardNotice />
    <main :class="screen.main">
      <SignInGate v-if="requireSignIn && !account" />
      <RouterView v-else />
    </main>
  </div>
</template>

<style>
/* The prototype screens were fixed-size frames; in the app the screen fills the window. */
#app > .screen {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
#app > .screen > main {
  flex: 1;
}
/* Ready screens fill the whole content area like the world pages: the scene covers it and the panel sits centred. */
#app > .screen.ready-screen > main {
  display: flex;
  flex-direction: column;
}
.ready-screen .ready-views {
  flex: 1;
  display: flex;
}
.ready-screen .ready-view.default-ready {
  position: static;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ready-screen .ready-view > .scene-background {
  z-index: 0;
}
.ready-screen .ready-shell {
  width: 100%;
}
/* The plant scene's acorn mascot decorates menus and ready screens; behind a game it would sit outside the play area. */
.game-shell {
  --stage-mascot: none;
}
/* Shortcut labels inside links and headings. */
.back-link kbd,
.text-link kbd {
  margin-left: 0.4rem;
}
.lobby-label kbd,
.leaderboard-toolbar kbd {
  min-width: 1.3rem;
  margin: 0 0.1rem;
}
button.text-link {
  border: 0;
  background: none;
  font: inherit;
  cursor: pointer;
}
button.ready-prompt {
  width: 100%;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
p.ready-prompt {
  opacity: 0.7;
}
.race-world .content {
  background: #4e5f6e;
}
/* The prototype's result screen is a magic-world sample; other worlds use their own ground colour. */
.screen.plant.result-screen .content {
  background: #3f7449;
}
.screen.racing.result-screen .content {
  background: #4e5f6e;
}
button.account {
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
}
</style>
