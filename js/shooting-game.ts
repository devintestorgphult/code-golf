import * as THREE from 'three';

// Game state
let camera: THREE.PerspectiveCamera;
let scene: THREE.Scene;
let renderer: THREE.WebGLRenderer;
let gun: THREE.Group;
const targets: THREE.Mesh[] = [];
const bullets: THREE.Mesh[] = [];
let score = 0;

// Movement state
const keys: { [key: string]: boolean } = {};
const moveSpeed = 0.15;
const playerPosition = new THREE.Vector3(0, 1.6, 5);

// Mouse state
let mouseX = 0;
let mouseY = 0;
const sensitivity = 0.002;

function init() {
    const container = document.getElementById('game-container');
    if (!container) return;

    // Scene setup
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb); // Sky blue

    // Camera setup (first person)
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.copy(playerPosition);

    // Renderer setup
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Ground
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x228b22 }); // Forest green
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Create gun
    createGun();

    // Create targets
    createTargets();

    // Event listeners
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('click', onShoot);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('resize', onWindowResize);

    // Request pointer lock on click
    container.addEventListener('click', () => {
        container.requestPointerLock();
    });

    // Start animation loop
    animate();
}

function createGun() {
    gun = new THREE.Group();

    // Gun barrel
    const barrelGeometry = new THREE.BoxGeometry(0.05, 0.05, 0.4);
    const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    barrel.position.set(0.15, -0.1, -0.3);
    gun.add(barrel);

    // Gun handle
    const handleGeometry = new THREE.BoxGeometry(0.04, 0.12, 0.08);
    const handleMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 }); // Brown
    const handle = new THREE.Mesh(handleGeometry, handleMaterial);
    handle.position.set(0.15, -0.16, -0.15);
    gun.add(handle);

    camera.add(gun);
    scene.add(camera);
}

function createTargets() {
    const targetPositions = [
        new THREE.Vector3(-5, 1.5, -10),
        new THREE.Vector3(0, 2, -15),
        new THREE.Vector3(5, 1, -8),
        new THREE.Vector3(-3, 2.5, -20),
        new THREE.Vector3(4, 1.8, -12),
    ];

    targetPositions.forEach(pos => {
        createTarget(pos);
    });
}

function createTarget(position: THREE.Vector3) {
    const targetGroup = new THREE.Group();

    // Target board (circular rings)
    const outerRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.8, 0.8, 0.1, 32),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
    );
    outerRing.rotation.x = Math.PI / 2;
    targetGroup.add(outerRing);

    const middleRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.12, 32),
        new THREE.MeshStandardMaterial({ color: 0xff0000 }),
    );
    middleRing.rotation.x = Math.PI / 2;
    targetGroup.add(middleRing);

    const innerRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.14, 32),
        new THREE.MeshStandardMaterial({ color: 0xffff00 }),
    );
    innerRing.rotation.x = Math.PI / 2;
    targetGroup.add(innerRing);

    // Stand
    const standGeometry = new THREE.BoxGeometry(0.1, 1.5, 0.1);
    const standMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
    const stand = new THREE.Mesh(standGeometry, standMaterial);
    stand.position.y = -0.75;
    targetGroup.add(stand);

    targetGroup.position.copy(position);

    // Store the outer ring as the hit target
    (outerRing as any).isTarget = true;
    targets.push(outerRing);

    scene.add(targetGroup);
}

function onKeyDown(event: KeyboardEvent) {
    keys[event.key.toLowerCase()] = true;
}

function onKeyUp(event: KeyboardEvent) {
    keys[event.key.toLowerCase()] = false;
}

function onMouseMove(event: MouseEvent) {
    if (document.pointerLockElement) {
        mouseX -= event.movementX * sensitivity;
        mouseY -= event.movementY * sensitivity;

        // Clamp vertical rotation
        mouseY = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, mouseY));

        camera.rotation.order = 'YXZ';
        camera.rotation.y = mouseX;
        camera.rotation.x = mouseY;
    }
}

function onPointerLockChange() {
    const instructions = document.getElementById('instructions');
    if (instructions) {
        instructions.style.display = document.pointerLockElement ? 'none' : 'block';
    }
}

function onShoot() {
    if (!document.pointerLockElement) return;

    // Create bullet
    const bulletGeometry = new THREE.SphereGeometry(0.05, 8, 8);
    const bulletMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00 });
    const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);

    // Position bullet at gun tip
    bullet.position.copy(camera.position);

    // Get shooting direction from camera
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(camera.quaternion);
    (bullet as any).velocity = direction.multiplyScalar(2);

    bullets.push(bullet);
    scene.add(bullet);
}

function updateMovement() {
    const direction = new THREE.Vector3();

    if (keys['w']) direction.z -= 1;
    if (keys['s']) direction.z += 1;
    if (keys['a']) direction.x -= 1;
    if (keys['d']) direction.x += 1;

    if (direction.length() > 0) {
        direction.normalize();

        // Rotate direction based on camera yaw
        const yaw = camera.rotation.y;
        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);
        const newX = direction.x * cos - direction.z * sin;
        const newZ = direction.x * sin + direction.z * cos;

        camera.position.x += newX * moveSpeed;
        camera.position.z += newZ * moveSpeed;
    }
}

function updateBullets() {
    const bulletsToRemove: THREE.Mesh[] = [];

    bullets.forEach(bullet => {
        const velocity = (bullet as any).velocity as THREE.Vector3;
        bullet.position.add(velocity);

        // Check collision with targets
        targets.forEach((target, index) => {
            if (!target.parent) return;

            const targetWorldPos = new THREE.Vector3();
            target.parent.getWorldPosition(targetWorldPos);

            const distance = bullet.position.distanceTo(targetWorldPos);
            if (distance < 1) {
                // Hit!
                score += 10;
                updateScore();

                // Remove target
                scene.remove(target.parent);
                targets.splice(index, 1);

                bulletsToRemove.push(bullet);

                // Respawn target at new position
                setTimeout(() => {
                    const newPos = new THREE.Vector3(
                        (Math.random() - 0.5) * 20,
                        1 + Math.random() * 2,
                        -5 - Math.random() * 20,
                    );
                    createTarget(newPos);
                }, 1000);
            }
        });

        // Remove bullets that are too far
        if (bullet.position.length() > 100) {
            bulletsToRemove.push(bullet);
        }
    });

    bulletsToRemove.forEach(bullet => {
        scene.remove(bullet);
        const index = bullets.indexOf(bullet);
        if (index > -1) bullets.splice(index, 1);
    });
}

function updateScore() {
    const scoreElement = document.getElementById('score');
    if (scoreElement) {
        scoreElement.textContent = `Score: ${score}`;
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    updateMovement();
    updateBullets();

    renderer.render(scene, camera);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
}
else {
    init();
}
