<template>
  <div class="detail-container">
    <!-- Header -->
    <header class="header">
      <div class="header-content">
        <h1 class="logo">Product Site</h1>
        <nav class="nav">
          <el-button @click="$router.push('/')" type="primary">Back to Home</el-button>
          <el-button v-if="!authStore.isAuthenticated" @click="$router.push('/login')">Login</el-button>
          <el-button v-if="!authStore.isAuthenticated" @click="$router.push('/register')">Register</el-button>
          <el-button v-else @click="handleLogout">Logout</el-button>
        </nav>
      </div>
    </header>

    <!-- Loading -->
    <div v-if="loading" class="loading">
      <el-skeleton :rows="10" animated />
    </div>

    <!-- Product Detail -->
    <div v-else-if="product" class="product-detail">
      <div class="product-main">
        <!-- Image Gallery -->
        <div class="image-section">
          <div class="main-image">
            <img :src="product.image_url" :alt="product.title" />
          </div>
        </div>

        <!-- Product Info -->
        <div class="info-section">
          <h1 class="product-title">{{ product.title }}</h1>
          <p class="product-description">{{ product.description }}</p>
          
          <div class="price-section">
            <span class="price-label">Price:</span>
            <span class="price-value">¥{{ product.price.toFixed(2) }}</span>
          </div>

          <div class="location-section">
            <span class="location-label">Location:</span>
            <span>{{ product.latitude }}, {{ product.longitude }}</span>
          </div>

          <div class="action-buttons">
            <el-button type="primary" size="large">Buy Now</el-button>
            <el-button size="large">Add to Cart</el-button>
          </div>
        </div>
      </div>

      <!-- Detailed Description -->
      <div class="detail-section">
        <h2 class="section-title">Product Details</h2>
        <div class="detail-content">
          <p>{{ product.details }}</p>
        </div>
      </div>

      <!-- Specifications -->
      <div class="detail-section">
        <h2 class="section-title">Specifications</h2>
        <el-table :data="specifications" stripe style="width: 100%">
          <el-table-column prop="name" label="Attribute" width="180" />
          <el-table-column prop="value" label="Value" />
        </el-table>
      </div>

      <!-- Map Location -->
      <div class="detail-section">
        <h2 class="section-title">Location on Map</h2>
        <div id="detail-map" class="detail-map"></div>
      </div>
    </div>

    <!-- Not Found -->
    <div v-else class="not-found">
      <el-result icon="error" title="Product Not Found" sub-title="The product you're looking for doesn't exist.">
        <template #extra>
          <el-button type="primary" @click="$router.push('/')">Back to Home</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth'
import { productApi } from '../api'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const product = ref(null)
const loading = ref(true)
const mapInstance = ref(null)
const AMap = ref(null)

const specifications = computed(() => [
  { name: 'Product ID', value: product.value?.id },
  { name: 'Latitude', value: product.value?.latitude },
  { name: 'Longitude', value: product.value?.longitude },
  { name: 'Listed Date', value: product.value?.created_at ? new Date(product.value.created_at).toLocaleDateString() : 'N/A' }
])

onMounted(async () => {
  await loadProduct()
})

async function loadProduct() {
  try {
    loading.value = true
    const response = await productApi.getProduct(route.params.id)
    product.value = response.data
    
    // Initialize map after product is loaded
    setTimeout(() => {
      initMap()
    }, 100)
  } catch (error) {
    if (error.response?.status === 404) {
      product.value = null
    } else {
      ElMessage.error('Failed to load product details')
    }
  } finally {
    loading.value = false
  }
}

async function initMap() {
  if (!product.value) return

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
  if (!AMap.value || !product.value) return

  mapInstance.value = new AMap.value.Map('detail-map', {
    zoom: 13,
    center: [product.value.longitude, product.value.latitude]
  })

  const marker = new AMap.value.Marker({
    position: [product.value.longitude, product.value.latitude],
    title: product.value.title
  })

  mapInstance.value.add(marker)
}

function handleLogout() {
  authStore.logout()
  ElMessage.success('Logged out successfully')
  router.push('/login')
}
</script>

<style scoped>
.detail-container {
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

.loading {
  max-width: 1200px;
  margin: 2rem auto;
  padding: 2rem;
  background: white;
  border-radius: 8px;
}

.product-detail {
  max-width: 1200px;
  margin: 2rem auto;
  padding: 0;
}

.product-main {
  display: grid;
  grid-template-columns: 500px 1fr;
  gap: 2rem;
  background: white;
  padding: 2rem;
  border-radius: 8px;
  margin-bottom: 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.image-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.main-image {
  width: 100%;
  aspect-ratio: 1;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  overflow: hidden;
}

.main-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.info-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.product-title {
  font-size: 1.5rem;
  color: #333;
  margin: 0;
}

.product-description {
  color: #666;
  line-height: 1.6;
}

.price-section {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding: 1rem 0;
  border-bottom: 1px solid #e0e0e0;
}

.price-label {
  color: #666;
  font-size: 1rem;
}

.price-value {
  color: #ff5000;
  font-size: 2rem;
  font-weight: bold;
}

.location-section {
  display: flex;
  gap: 1rem;
  color: #666;
}

.action-buttons {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.detail-section {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  margin-bottom: 2rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 1.25rem;
  margin-bottom: 1rem;
  color: #333;
}

.detail-content {
  line-height: 1.8;
  color: #666;
}

.detail-map {
  width: 100%;
  height: 400px;
  border-radius: 4px;
}

.not-found {
  max-width: 1200px;
  margin: 4rem auto;
}

@media (max-width: 768px) {
  .product-main {
    grid-template-columns: 1fr;
  }
  
  .main-image {
    max-width: 100%;
  }
}
</style>
