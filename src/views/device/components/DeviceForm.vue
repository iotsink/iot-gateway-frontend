<template>
  <el-dialog
    :model-value="visible"
    :title="isEdit ? '编辑设备' : '创建设备'"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="$emit('update:visible', $event)"
    @open="onDialogOpen"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="设备名称" prop="deviceName">
        <el-input v-model="form.deviceName" placeholder="请输入设备名称" />
      </el-form-item>
      <el-form-item label="所属产品" prop="productKey">
        <el-select
          v-model="form.productKey"
          placeholder="请选择产品"
          filterable
          :disabled="isEdit"
          :loading="loadingProducts"
          style="width: 100%"
        >
          <el-option v-for="p in products" :key="p.productKey" :label="p.productName" :value="p.productKey" />
        </el-select>
        <div v-if="!loadingProducts && products.length === 0" class="form-tip">
          暂无可用产品，请先在产品管理中创建产品
        </div>
      </el-form-item>
      <el-form-item label="设备类型">
        <el-input v-model="form.deviceType" placeholder="默认 default" />
      </el-form-item>
      <el-form-item label="描述">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="设备描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleSubmit">{{ isEdit ? '保存' : '创建' }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { deviceApi, productApi } from '@/api'
import type { Device, CreateDeviceDto, Product } from '@/types'

const props = defineProps<{ visible: boolean; editData?: Device | null }>()
const emit = defineEmits<{ 'update:visible': [val: boolean]; saved: [] }>()

const isEdit = ref(false)
const loading = ref(false)
const loadingProducts = ref(false)
const formRef = ref<FormInstance>()
const products = ref<Product[]>([])

const form = reactive<CreateDeviceDto>({
  deviceName: '',
  productKey: '',
  deviceType: '',
  description: '',
})

const rules: FormRules = {
  deviceName: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
  productKey: [{ required: true, message: '请选择所属产品', trigger: 'change' }],
}

async function loadProducts() {
  loadingProducts.value = true
  try {
    const res = await productApi.getProducts({ page: 1, pageSize: 100 })
    products.value = res?.list || []
  } catch (e) {
    console.warn('加载产品列表失败', e)
    products.value = []
  } finally {
    loadingProducts.value = false
  }
}

function onDialogOpen() {
  loadProducts()
}

watch(() => props.visible, (val) => {
  if (val) {
    if (props.editData) {
      isEdit.value = true
      Object.assign(form, {
        deviceName: props.editData.deviceName,
        productKey: props.editData.productKey,
        deviceType: props.editData.deviceType,
        description: props.editData.description || '',
      })
    } else {
      isEdit.value = false
      Object.assign(form, { deviceName: '', productKey: '', deviceType: '', description: '' })
    }
  }
  formRef.value?.clearValidate()
})

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    if (isEdit.value && props.editData) {
      await deviceApi.updateDevice(props.editData.id, form)
      ElMessage.success('设备更新成功')
    } else {
      await deviceApi.createDevice(form)
      ElMessage.success('设备创建成功')
    }
    emit('update:visible', false)
    emit('saved')
  } finally { loading.value = false }
}
</script>

<style lang="scss" scoped>
@use '@/assets/styles/variables' as *;
.form-tip {
  font-size: 12px;
  color: $text-placeholder;
  margin-top: 4px;
}
</style>
