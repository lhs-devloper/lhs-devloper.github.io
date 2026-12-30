/*
 * 첫 화면의 언덕과 양.
 * 언덕 세 겹이 천천히 흐르고 맨 앞과 맨 뒤 언덕에서 양이 걷는다. 뒤쪽 양은 작고 느리다.
 * 맨 뒤 언덕을 클릭하면 그곳에, 다른 곳을 클릭하면 맨 앞 언덕에 양이 한 마리 늘어난다.
 */
(() => {
    const canvas = document.getElementById('hero-hill');
    if (!canvas) return;

    /* 색 변수, 기준 높이, 굴곡, 물결 수, 흐르는 속도 (높이는 화면 높이 대비).
       scale은 그 언덕을 걷는 양의 크기와 속도 비율(가운데 언덕에는 양이 없다) */
    const HILLS = [
        { color: '--hill-far', base: 0.62, amp: 0.075, waves: 1.5, speed: 0.048, scale: 0.36 },
        { color: '--hill-mid', base: 0.73, amp: 0.07, waves: 1.1, speed: 0.112 },
        { color: '--hill-near', base: 0.88, amp: 0.045, waves: 0.8, speed: 0.24, scale: 1 },
    ];
    const MAX_SHEEP = 12;
    /* 스프라이트 한 프레임 크기와 프레임 수 */
    const FRAME_W = 360;
    const FRAME_H = 300;
    const FRAMES = 8;

    const ctx = canvas.getContext('2d');
    const root = document.documentElement;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* hill은 걷는 언덕의 순번(0이 가장 멀다), x는 화면 왼쪽 밖(0)에서 오른쪽 밖(1)까지의 위치 */
    const flock = [
        { hill: 0, x: 0.55, speed: 1 },
        { hill: 2, x: 0.72, speed: 0.9 },
    ];
    let width = 0;
    let height = 0;
    let sheepW = 0;
    let time = 0;
    let last = 0;
    let frame = 0;
    let colors = {};

    const image = new Image();
    image.onload = () => draw();
    image.src = './data/sheep.png';

    function readColors() {
        const style = getComputedStyle(root);
        for (const name of ['--orb', ...HILLS.map((h) => h.color)]) {
            colors[name] = style.getPropertyValue(name).trim();
        }
    }

    function resize() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        sheepW = Math.max(110, Math.min(190, width * 0.15));
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        draw();
    }

    function hillY(hill, x) {
        const u = (x / Math.max(width, 700)) * Math.PI * 2;
        const big = Math.sin(u * hill.waves + time * hill.speed + hill.base * 9);
        const small = Math.sin(u * hill.waves * 2.1 + time * hill.speed * 0.6 + hill.base * 20);
        return height * (hill.base + hill.amp * (big + 0.35 * small));
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        /* 해(다크에서는 달). 좁은 화면에서는 글자와 버튼을 피해 인사말 오른쪽 빈자리에 뜬다 */
        ctx.fillStyle = colors['--orb'];
        ctx.beginPath();
        if (width < 768) ctx.arc(width * 0.95 - 32, 98, 30, 0, Math.PI * 2);
        else ctx.arc(width * 0.86, height * 0.27, Math.min(width * 0.075, 64), 0, Math.PI * 2);
        ctx.fill();

        /* 먼 언덕부터 언덕과 그 위의 양을 차례로 그려, 뒤쪽 양은 앞 언덕에 가려진다 */
        HILLS.forEach((hill, i) => {
            ctx.fillStyle = colors[hill.color];
            ctx.beginPath();
            ctx.moveTo(0, height);
            for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, hillY(hill, x));
            ctx.lineTo(width + 8, height);
            ctx.fill();

            for (const sheep of flock) {
                if (sheep.hill === i) drawSheep(sheep, hill);
            }
        });
    }

    function drawSheep(sheep, ground) {
        if (!image.complete || !image.naturalWidth) return;
        const w = sheepW * ground.scale;
        const h = w * FRAME_H / FRAME_W;
        const x = sheep.x * (width + w * 2) - w;
        const reach = 20 * ground.scale;
        const step = Math.floor(time * 22 * sheep.speed) % FRAMES;
        ctx.save();
        ctx.translate(x, hillY(ground, x));
        ctx.rotate(Math.atan((hillY(ground, x + reach) - hillY(ground, x - reach)) / (reach * 2)));
        ctx.drawImage(image, FRAME_W * step, 0, FRAME_W, FRAME_H, -w / 2, -h * 0.87, w, h);
        ctx.restore();
    }

    function animate(now) {
        frame = requestAnimationFrame(animate);
        const delta = last ? Math.min(now - last, 50) : 0;
        last = now;
        time += delta / 1000;
        for (const sheep of flock) {
            sheep.x -= delta * 0.00006 * sheep.speed * HILLS[sheep.hill].scale;
            if (sheep.x < 0) sheep.x = 1;
        }
        draw();
    }

    canvas.addEventListener('click', (e) => {
        /* 맨 뒤 언덕이 보이는 자리를 눌렀을 때만 뒤쪽에 넣는다 */
        const tops = HILLS.map((h) => hillY(h, e.offsetX));
        const onFar = e.offsetY >= tops[0] && e.offsetY < Math.min(tops[1], tops[2]);
        const hill = onFar ? 0 : HILLS.length - 1;
        const w = sheepW * HILLS[hill].scale;
        flock.push({
            hill,
            x: (e.offsetX + w) / (width + w * 2),
            speed: 0.7 + Math.random() * 0.7,
        });
        if (flock.length > MAX_SHEEP) flock.shift();
        draw();
    });

    /* 테마 토글 → 낮과 밤을 바꾼다 */
    new MutationObserver(() => {
        readColors();
        draw();
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    readColors();
    new ResizeObserver(resize).observe(canvas);

    /* 화면 밖에서는 멈추고, 움직임 줄이기 설정에서는 정지 화면만 보여 준다 */
    if (!still) {
        new IntersectionObserver((entries) => {
            cancelAnimationFrame(frame);
            last = 0;
            if (entries[entries.length - 1].isIntersecting) frame = requestAnimationFrame(animate);
        }).observe(canvas);
    }
})();
