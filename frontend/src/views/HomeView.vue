<template>
  <div class="home-container">
    <!-- Header -->
    <header class="header">
      <div class="header-content">
        <h1 class="logo">Product Site</h1>
        <nav class="nav">
          <el-button v-if="!authStore.isAuthenticated" @click="$router.push('/login')" type="primary">Login</el-button>
          <el-button v-if="!authStore.isAuthenticated" @click="$router.push('/register')">Register</el-button>
          <el-button v-else @click="handleLogout">Logout</el-button>
        </nav>
      </div>
    </header>

    <!-- Main Content -->
    <div class="main-content">
      <!-- Map Section -->
      <div class="map-section">
        <h2 class="section-title">Products on Map</h2>
        <div id="container" class="map-container"></div>
      </div>

      <!-- Product List Section -->
      <div class="list-section">
        <h2 class="section-title">All Products</h2>
        <div class="product-list">
          <div 
            v-for="product in products" 
            :key="product.id" 
            class="product-card"
            @click="goToDetail(product.id)"
          >
            <img :src="product.image_url" :alt="product.title" class="product-image" />
            <div class="product-info">
              <h3 class="product-title">{{ product.title }}</h3>
              <p class="product-description">{{ product.description }}</p>
              <div class="product-price">¥{{ product.price.toFixed(2) }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth'
import { productApi } from '../api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const authStore = useAuthStore()
const products = ref([])
const mapInstance = ref(null)
const AMap = ref(null)

onMounted(async () => {
  await loadProducts()
  await initMap()
})

async function loadProducts() {
  try {
    const response = await productApi.getProducts()
    products.value = response.data.products
  } catch (error) {
    ElMessage.error('Failed to load products')
  }
}

async function initMap() {
  // Load AMap script
  if (window.AMap) {
    AMap.value = window.AMap
    renderMap()
    return
  }

  const script = document.createElement('script')
  script.src = 'https://webapi.amap.com/maps?v=2.0&key=YOUR_AMAP_KEY_HERE'
  script.onload = () => {
    AMap.value = window.AMap
    renderMap()
  }
  document.head.appendChild(script)
}

function renderMap() {
  if (!AMap.value) return

  mapInstance.value = new AMap.value.Map('container', {
    zoom: 11,
    center: [116.4074, 39.9042]
  })

  // Add markers for each product
  products.value.forEach(product => {
    const marker = new AMap.value.Marker({
      position: [product.longitude, product.latitude],
      title: product.title
    })

    marker.on('click', () => {
      goToDetail(product.id)
    })

    mapInstance.value.add(marker)
  })
}

function goToDetail(productId) {
  router.push(`/product/${productId}`)
}

function handleLogout() {
  authStore.logout()
  ElMessage.success('Logged out successfully')
  router.push('/login')
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  background: #f5f5f5;
}

.header {
  background: #ff5000;
  padding: 1rem 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.logo {
  color: white;
  font-size: 1.5rem;
  font-weight: bold;
}

.nav {
  display: flex;
  gap: 1rem;
}

.main-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem;
}

.map-section {
  margin-bottom: 2rem;
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 1.25rem;
  margin-bottom: 1rem;
  color: #333;
}

.map-container {
  width: 100%;
  height: 400px;
  border-radius: 4px;
}

.list-section {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.product-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

.product-card {
  cursor: pointer;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.product-image {
  width: 100%;
  height: 200px;
  object-fit: cover;
}

.product-info {
  padding: 1rem;
}

.product-title {
  font-size: 1rem;
  margin-bottom: 0.5rem;
  color: #333;
}

.product-description {
  font-size: 0.875rem;
  color: #666;
  margin-bottom: 0.5rem;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.product-price {
  color: #ff5000;
  font-size: 1.25rem;
  font-weight: bold;
}
</style>
