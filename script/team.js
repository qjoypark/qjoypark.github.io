(() => {
    const dialog = document.getElementById('team-photo');
    if (!dialog.showModal) return; // The portrait links can also open the files directly.

    const members = [...document.querySelectorAll('.team-member')];
    const gallery = document.querySelector('.gallery-open');
    const image = dialog.querySelector('img');
    let current = 0;

    function show(index) {
        current = (index + members.length) % members.length;
        const member = members[current];
        const name = member.querySelector('.member-name').textContent;
        const role = member.querySelector('.member-role').textContent;
        const school = member.querySelector('.member-school').textContent;
        const major = member.closest('.team-major')?.querySelector('h3')?.textContent;
        const year = member.querySelector('.member-year')?.textContent;
        image.src = member.href;
        image.alt = 'Photo of ' + name;
        dialog.querySelector('#photo-name').textContent = name;
        dialog.querySelector('#photo-role').textContent = role;
        dialog.querySelector('#photo-school').textContent = school;
        dialog.querySelector('#photo-study').textContent = [major, year].filter(Boolean).join(' · ');
    }

    gallery.hidden = false;
    gallery.addEventListener('click', () => {
        show(0);
        dialog.showModal();
    });
    members.forEach((member, index) => {
        member.setAttribute('aria-haspopup', 'dialog');
        member.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            show(index);
            dialog.showModal();
        });
    });
    dialog.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => show(current + Number(button.dataset.step)));
    });
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') show(current - 1);
        if (event.key === 'ArrowRight') show(current + 1);
    });
    dialog.querySelector('.photo-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
        if (event.target === dialog) dialog.close();
    });
})();
