import '../styles/base.css';
import '../styles/components.css';
import { mount } from 'svelte';
import Home from './Home.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Missing #app element');

export default mount(Home, { target });
