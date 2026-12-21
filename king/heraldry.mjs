// HUD paths share a 32-unit grid. Sprites and the combat renderer remain pixel art.
const paths = {
 king:'<path fill="#8263ce" d="M3 11h26l-2 15-11 5-11-5Z"/><path fill="#17152b" d="M5 14h22l-3 9H8Z"/><path d="M1 2l9 7 6-8 6 8 9-7-4 11H5ZM7 16l7 2v3l-5-1zm18 0-7 2v3l5-1zM12 30v-5h8v5z"/><path fill="#fff9da" d="M16 5l3 4-3 3-3-3z"/>',
 helm:'<path d="M4 24V13Q4 4 16 3t12 10v11l-8 5v-9l5-4v-3l-8 3v14h-2V16l-8-3v3l5 4v9z"/><path fill="#fff6cd" d="M14 1h4v13h-4z"/>',
 sword:'<path d="M3 2l7 2 17 20-3 3L4 10zm26 0-7 2L5 24l3 3L28 10z"/><path fill="none" stroke="#ffce68" stroke-width="3" d="M3 18l11 11m4 0 11-11M3 29l4-4m18 0 4 4"/>',
 spark:'<path d="M16 1l4 11 11 4-11 4-4 11-4-11-11-4 11-4zM5 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1zm22 21 1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>',
 chart:'<path d="M3 17h6v11H3zm10-7h6v18h-6zM23 3h6v25h-6z"/>',
 map:'<path d="M1 6l9-4v23l-9 4zm11-4 8 4v23l-8-4zm10 4 9-4v23l-9 4z"/><circle fill="#b94d44" cx="16" cy="15" r="3"/>',
 gear:'<path fill-rule="evenodd" d="M13 1h6l1 4 3 1 4-2 3 5-3 3 1 2 4 1v5l-5 1-1 3 2 3-5 3-3-3-2 1-1 4h-5l-1-5-3-1-3 2-3-5 3-3-1-2-4-1v-5l5-1 1-3-2-3 5-3 2 3 2-1zM22 16a6 6 0 1 0-12 0 6 6 0 1 0 12 0"/>',
 heart:'<path fill="#f25059" stroke="#ff9586" d="M16 29C-13 9 8-4 16 8c8-12 29 1 0 21Z"/><path fill="#ffd9bc" d="M6 13q0-6 6-5l-3 2-1 4Z"/>',
 bag:'<path d="M9 2l7 2 7-2-3 7q20 20-4 21Q-8 29 12 9Z"/><path fill="#95531b" d="M9 8h14v3H9zM16 14l4 6-4 5-4-5z"/>',
 coin:'<circle cx="16" cy="16" r="14"/><circle cx="16" cy="16" r="10" fill="none" stroke="#ba7a29" stroke-width="2"/><path fill="#ffeeb1" d="M16 8l5 8-5 8-5-8z"/>',
 bolt:'<path d="M18 1H9L4 18h10L10 31l18-20H17l5-10Z"/>',
 stone:'<path d="M16 0 29 16 16 32 3 16Z"/><path fill="#62e2cd" d="M16 4 25 16 16 28 7 16Z"/>',
}
export function crest(key,size=30){
 return '<svg class="crest" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 32 32" fill="currentColor">'+paths[key]+'</svg>'
}
