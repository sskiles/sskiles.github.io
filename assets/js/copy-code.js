document.addEventListener('DOMContentLoaded', () => {
    const codeBlocks = document.querySelectorAll('div.highlighter-rouge, figure.highlight');

    codeBlocks.forEach((block) => {
        const code = block.querySelector('pre code');
        if (!code) return;

        const button = document.createElement('button');
        button.className = 'copy-code-button';
        button.type = 'button';
        button.innerText = 'Copy';
        button.setAttribute('aria-label', 'Copy code to clipboard');

        button.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(code.innerText.trim());
                button.innerText = 'Copied!';
                setTimeout(() => {
                    button.innerText = 'Copy';
                }, 2000);
            } catch (err) {
                button.innerText = 'Error';
            }
        });

        block.appendChild(button);
    });
});
