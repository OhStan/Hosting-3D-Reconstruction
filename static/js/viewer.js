
import * as THREE from 'three';

import { PLYLoader } from
    'three/addons/loaders/PLYLoader.js';

import { OrbitControls } from
    'three/addons/controls/OrbitControls.js';


// ========================================
// 1. PUBLIC CLOUDFLARE R2 MODEL URLS
// ========================================

const MODELS = {
    agisoft: {
        name: 'Agisoft Metashape',
        url: 'https://pub-6b29ad776efe4ed1adecffc3251a62c7.r2.dev/Agisoft/Agisoft_Export_BCIT_HealthSciBd.ply',
        container: 'agisoft-viewer'
    },

    vggt: {
        name: 'VGGT',
        url: 'https://pub-6b29ad776efe4ed1adecffc3251a62c7.r2.dev/VGGT/VGGT_Export_recons_reposition.ply',
        container: 'vggt-viewer'
    }
};


// ========================================
// 2. CREATE VIEWER
// ========================================

function createViewer(modelConfig) {

    const container = document.getElementById(
        modelConfig.container
    );

    if (!container) {
        console.error('Viewer container not found');
        return;
    }

    // Scene
    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0xe6e6e6);


    // Camera
    const camera = new THREE.PerspectiveCamera(
        60,
        container.clientWidth / container.clientHeight,
        0.01,
        100000
    );


    // Renderer
    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

    container.appendChild(renderer.domElement);


    // Controls
    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Save the initial camera view
    let initialCameraPosition;
    let initialTarget;

    function saveInitialView() {
        initialCameraPosition = camera.position.clone();
        initialTarget = controls.target.clone();
    }


    // Lighting for mesh
    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.5
    );

    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(
        0xffffff,
        1.5
    );

    directionalLight.position.set(10, 20, 10);

    scene.add(directionalLight);


    // Loading indicator
    const loading = document.createElement('div');

    loading.style.cssText = `
        position: absolute;
        bottom: 15px;
        left: 15px;
        color: black;
        background: rgba(255, 255, 255, 0.7);
        padding: 10px 15px;
        border-radius: 5px;
        font-size: 13px;
        z-index: 5;
    `;

    loading.textContent = 'Loading 3D model...';

    container.appendChild(loading);
    
    // Add axes
    const axesHelper = new THREE.AxesHelper(100);
    
    // Set custom axis colors
    axesHelper.setColors(
    0x00ff00,  // X-axis: Lime
    0xff0000,  // Y-axis: Red
    0x0000ff   // Z-axis: Blue
    );
    
    scene.add(axesHelper);
    
    axesHelper.visible = true;
    axesHelper.renderOrder = 999;

    // ========================================
    // 3. LOAD PLY
    // ========================================

    const loader = new PLYLoader();

    loader.load(

        modelConfig.url,

        (geometry) => {

            // Bounding box
            geometry.computeBoundingBox();

            const center = geometry.boundingBox.getCenter(
                new THREE.Vector3()
            );

            // Center model
            geometry.translate(
                -center.x,
                -center.y,
                -center.z
            );

            geometry.computeBoundingSphere();

            const radius = geometry.boundingSphere.radius;


            // ========================================
            // 4. DETECT MESH OR POINT CLOUD
            // ========================================

            let object;

            const hasColors =
                geometry.attributes.color !== undefined;

            if (geometry.index !== null) {

                // TRIANGULAR MESH

                geometry.computeVertexNormals();

                const material = new THREE.MeshStandardMaterial({
                    vertexColors: hasColors,
                    color: hasColors ? 0xffffff : 0xb0b0b0,
                    side: THREE.DoubleSide,
                    roughness: 0.85
                });

                object = new THREE.Mesh(
                    geometry,
                    material
                );

                console.log(
                    modelConfig.name + ': Mesh loaded'
                );

            } else {

                // POINT CLOUD

                const material = new THREE.PointsMaterial({
                    size: Math.max(radius * 0.001, 0.001),
                    vertexColors: hasColors,
                    color: hasColors ? 0xffffff : 0xb0b0b0,
                    sizeAttenuation: true
                });

                object = new THREE.Points(
                    geometry,
                    material
                );

                console.log(
                    modelConfig.name + ': Point cloud loaded'
                );

            }


            // Add to scene
            scene.add(object);


            // ========================================
            // 5. AUTOMATIC CAMERA POSITION
            // ========================================

            const distance = radius * 2.5;

            camera.position.set(
                distance,
                distance * 0.8,
                distance
            );

            camera.near = Math.max(radius / 10000, 0.001);
            camera.far = Math.max(radius * 100, 1000);

            camera.updateProjectionMatrix();

            controls.target.set(0, 0, 0);

            controls.minDistance = radius * 0.05;
            controls.maxDistance = radius * 20;

            controls.update();


            // Remove loading indicator
            loading.remove();

        },

        // ========================================
        // 6. DOWNLOAD PROGRESS
        // ========================================

        (xhr) => {

            if (xhr.total > 0) {

                const percent = (
                    xhr.loaded / xhr.total * 100
                ).toFixed(1);

                loading.textContent =
                    `Loading ${modelConfig.name}: ${percent}%`;

            } else {

                loading.textContent =
                    `Loading ${modelConfig.name}: ` +
                    `${(xhr.loaded / 1024 / 1024).toFixed(1)} MB`;

            }

        },

        // ========================================
        // 7. ERROR HANDLING
        // ========================================

        (error) => {

            console.error(
                modelConfig.name + ' loading failed:',
                error
            );

            loading.textContent =
                'Failed to load model. Check URL and CORS.';

        }

    );


    // ========================================
    // 8. ANIMATION
    // ========================================

    function animate() {

        requestAnimationFrame(animate);

        controls.update();

        renderer.render(scene, camera);

    }

    animate();


    // ========================================
    // 9. RESPONSIVE RESIZING
    // ========================================

    const resizeObserver = new ResizeObserver(() => {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;

        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

    });

    resizeObserver.observe(container);

}


// ========================================
// 10. INITIALIZE BOTH VIEWERS
// ========================================

createViewer(MODELS.agisoft);

createViewer(MODELS.vggt);


// Add reset button

function resetView() {
    camera.position.copy(initialCameraPosition);
    controls.target.copy(initialTarget);

    camera.zoom = 1;
    camera.updateProjectionMatrix();

    controls.update();
}

// Register button event listener
// document.getElementById("resetViewBtn").addEventListener("click", resetView);


