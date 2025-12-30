import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as THREE from 'three';

// CONST

const rootStyles = getComputedStyle(document.documentElement);
const accentColor = rootStyles.getPropertyValue('--accent-color').trim();
const backgroundColor = rootStyles.getPropertyValue('--background-color').trim();
const contrastColor = rootStyles.getPropertyValue('--contrast-color').trim();


// SETUP

const scene = new THREE.Scene();
scene.background = new THREE.Color(backgroundColor);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 1000);
camera.position.z = 200;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.rotateSpeed = 0.5;
controls.enablePan = false;
controls.enableZoom = true;

const pointLight0 = new THREE.PointLight(0xffffff, 500, 1000, 1.5);
pointLight0.position.set(50, 50, 50);
scene.add(pointLight0);

const pointLight1 = new THREE.PointLight(0xffffff, 500, 1000, 1.5);
pointLight1.position.set(-50, 50, 50);
scene.add(pointLight1);

const pointLight2 = new THREE.PointLight(0xffffff, 500, 1000, 1.5);
pointLight2.position.set(50, -50, 50);
scene.add(pointLight2);

const pointLight3 = new THREE.PointLight(0xffffff, 500, 1000, 1.5);
pointLight3.position.set(-50, -50, 50);
scene.add(pointLight3);

const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambientLight);

const vision_SIZE = 50;

const box = new THREE.BoxHelper(new THREE.Mesh(new THREE.BoxGeometry(vision_SIZE * 2, vision_SIZE * 2, vision_SIZE * 2)), contrastColor);
scene.add(box);

const boidGroup = new THREE.Group();
scene.add(boidGroup);


let seperation = 1;
let cohesion = 1;
let alignment = 0.1;
let population = 1000;
let vision = 10;
const MAXS = 0.1;
const MAXC = 0.1;
const MAXA = 0.1;
const MAXV = 0.5;

let entities = [];

document.getElementById("seperation").value = seperation
document.getElementById("cohesion").value = cohesion
document.getElementById("alignment").value = alignment
document.getElementById("population").value = population
document.getElementById("vision").value = vision

////////////////////////////////////////////////////////////////////////////////////////////////////


// CONTROLS

document.getElementById("seperation").addEventListener("input", (e) => {
  seperation = parseFloat(e.target.value);
});

document.getElementById("cohesion").addEventListener("input", (e) => {
  cohesion = parseFloat(e.target.value);
});

document.getElementById("alignment").addEventListener("input", (e) => {
  alignment = parseFloat(e.target.value);
});

document.getElementById("alignment").addEventListener("input", (e) => {
  alignment = parseFloat(e.target.value);
});

document.getElementById("population").addEventListener("input", (e) => {
  population = parseFloat(e.target.value);
});

document.getElementById("vision").addEventListener("input", (e) => {
  vision = parseFloat(e.target.value);
});

document.getElementById("reset").addEventListener("click", (e) => {
  boidGroup.clear()
  entities.length = 0

  for (let i = 0; i < population; i++) {
    const boid = new Boid();
    boidGroup.add(boid.object);
    entities.push(boid);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.code === "Space") {
    document.body.classList.add("hide-cursor");
  } 
  if (e.code === "KeyR") {
    controls.autoRotate = true;
  }
});

document.addEventListener("keyup", (e) => {
  if (e.code === "Space") {
    document.body.classList.remove("hide-cursor");
  } 
  if (e.code === "KeyR") {
    controls.autoRotate = false;
  }
});

////////////////////////////////////////////////////////////////////////////////////////////////////

class Boid {
  constructor() {
    this.position = new THREE.Vector3((Math.random() - 0.5) * 2 * vision_SIZE, (Math.random() - 0.5) * 2 * vision_SIZE, (Math.random() - 0.5) * 2 * vision_SIZE);
    this.velocity = new THREE.Vector3((Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.1);
    this.object = null;
    
    this.NET = 0;
    this.NETS = new THREE.Vector3(0, 0, 0);
    this.AS = new THREE.Vector3(0, 0, 0);
    this.NETC = new THREE.Vector3(0, 0, 0);
    this.AC = new THREE.Vector3(0, 0, 0);
    this.NETA = new THREE.Vector3(0, 0, 0);
    this.AA = new THREE.Vector3(0, 0, 0);

    this.draw();
  }

  draw() {
    const geometry = new THREE.ConeGeometry(0.5, 1.5, 8); // radius, height, segments
    geometry.rotateX(Math.PI / 2)
    const material = new THREE.MeshStandardMaterial({ color: accentColor });
    this.object = new THREE.Mesh(geometry, material);
    boidGroup.add(this.object);
  }

  loop() {
    this.NET = 0;
    this.NETS = new THREE.Vector3(0, 0, 0);
    this.AS = new THREE.Vector3(0, 0, 0);
    this.NETC = new THREE.Vector3(0, 0, 0);
    this.AC = new THREE.Vector3(0, 0, 0);
    this.NETA = new THREE.Vector3(0, 0, 0);
    this.AA = new THREE.Vector3(0, 0, 0);
    
    for (const entity of entities) {
      if (entity === this) continue;
      let dist = this.position.distanceTo(entity.position) || 0;
      if (dist < vision) {
        this.NET++;
        // seperation
        const magnitude = this.position.distanceTo(entity.position);
        const vector = this.position.clone().sub(entity.position).normalize();  // inversely proportional to distance squared
        const acceleration = vector.divideScalar(magnitude);
        this.NETS.add(acceleration);

        // cohesion
        this.NETC.add(entity.position);

        // alignment
        this.NETA.add(entity.velocity).normalize();
      }
    }

    if (this.NET > 0) {
      this.AS = this.NETS.clone().divideScalar(this.NET).multiplyScalar(seperation);
      this.AC = this.NETC.clone().divideScalar(this.NET).sub(this.position).multiplyScalar(cohesion);
      this.AA = this.NETA.clone().sub(this.velocity).multiplyScalar(alignment);

      this.AS.clampLength(0, MAXS);
      this.AC.clampLength(0, MAXC);
      this.AA.clampLength(0, MAXA);
    }

    for (const axis of ['x', 'y', 'z']) {
      if (this.position[axis] > vision_SIZE) {
        this.position[axis] = -vision_SIZE;
      }
      if (this.position[axis] < -vision_SIZE) {
        this.position[axis] = vision_SIZE;
      }
    }
  
    this.velocity.add(this.AC).add(this.AA).add(this.AS);
    this.velocity.clampLength(0, MAXV)
    this.position.add(this.velocity);
    this.object.position.copy(this.position);
    this.object.lookAt(this.position.clone().add(this.velocity));
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////

// PROGRAM

for (let i = 0; i < population; i++) {
  const boid = new Boid();
  boidGroup.add(boid.object);
  entities.push(boid);
}

function animate() {
  for (const entity of entities) {
    entity.loop();
  }
  controls.update();
  requestAnimationFrame(animate);
  renderer.render(scene, camera);
}
animate();
