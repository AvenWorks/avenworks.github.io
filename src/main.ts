import { createApp } from 'vue';
import './style.css';
import Home from './Home.vue';

if (new URLSearchParams(location.search).has('desktop')) {
    import('./App.tsx').then(({ App }) => createApp(App).mount('#app'));
} else {
    createApp(Home).mount('#app');
}
