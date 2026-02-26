<template>
  <el-dialog
    :model-value="visible"
    :title="isEdit ? '编辑产品' : '创建产品'"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="$emit('update:visible', $event)"
  >
    <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
      <el-form-item label="产品名称" prop="productName">
        <el-input v-model="form.productName" placeholder="请输入产品名称" maxlength="128" />
      </el-form-item>
      <el-form-item label="产品类型" prop="productType">
        <el-select v-model="form.productType" placeholder="请选择">
          <el-option label="直连设备" value="device" />
          <el-option label="网关设备" value="gateway" />
        </el-select>
      </el-form-item>
      <el-form-item label="接入协议" prop="protocolType">
        <el-select v-model="form.protocolType" placeholder="请选择">
          <el-option label="MQTT" value="mqtt" />
          <el-option label="CoAP" value="coap" />
          <el-option label="HTTP" value="http" />
        </el-select>
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入产品描述" maxlength="512" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="$emit('update:visible', false)">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleSubmit">
        {{ isEdit ? '保存' : '创建' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import { productApi } from '@/api'
import type { Product, CreateProductDto } from '@/types'

const props = defineProps<{
  visible: boolean
  editData?: Product | null
}>()

const emit = defineEmits<{
  'update:visible': [val: boolean]
  saved: []
}>()

const isEdit = ref(false)
const loading = ref(false)
const formRef = ref<FormInstance>()

const form = reactive<CreateProductDto>({
  productName: '',
  productType: 'device',
  protocolType: 'mqtt',
  description: '',
})

const rules: FormRules = {
  productName: [{ required: true, message: '请输入产品名称', trigger: 'blur' }],
}

watch(
  () => props.visible,
  (val) => {
    if (val && props.editData) {
      isEdit.value = true
      Object.assign(form, {
        productName: props.editData.productName,
        productType: props.editData.productType,
        protocolType: props.editData.protocolType,
        description: props.editData.description || '',
      })
    } else if (val) {
      isEdit.value = false
      Object.assign(form, { productName: '', productType: 'device', protocolType: 'mqtt', description: '' })
    }
    formRef.value?.clearValidate()
  },
)

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    if (isEdit.value && props.editData) {
      await productApi.updateProduct(props.editData.productKey, form)
      ElMessage.success('产品更新成功')
    } else {
      await productApi.createProduct(form)
      ElMessage.success('产品创建成功')
    }
    emit('update:visible', false)
    emit('saved')
  } finally {
    loading.value = false
  }
}
</script>
