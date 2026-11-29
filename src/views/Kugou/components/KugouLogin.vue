<!-- 酷狗扫码登录 -->
<template>
  <div class="kugou-login">
    <n-alert type="info" :bordered="false" class="tip-alert">
      使用酷狗音乐 App 扫码登录，登录后可播放 VIP 歌曲、查看个人歌单。
    </n-alert>
    <div class="qr-wrapper">
      <n-spin :show="loading">
        <div class="qr">
          <n-image
            v-if="qrImage"
            :src="qrImage"
            :alt="tipText"
            width="180"
            height="180"
            object-fit="contain"
            preview-disabled
          />
          <div v-else class="qr-placeholder">
            <n-skeleton width="180" height="180" />
          </div>
        </div>
      </n-spin>
    </div>
    <n-text class="tip" depth="3">{{ tipText }}</n-text>
    <n-button v-if="expired" size="small" strong secondary round @click="loadQr">
      <template #icon>
        <SvgIcon name="Refresh" />
      </template>
      刷新二维码
    </n-button>
  </div>
</template>

<script setup lang="ts">
import { kugouQrCheck, kugouQrCreate, kugouQrKey } from "@/api/kugou";
import { useKugouStore } from "@/stores";

const emit = defineEmits<{
  success: [];
}>();

const kugouStore = useKugouStore();

const qrKey = ref("");
const qrImage = ref("");
const status = ref(1);
const loading = ref(false);
const expired = ref(false);

const tipText = computed(() => {
  switch (status.value) {
    case 0:
      return "二维码已过期，请刷新";
    case 2:
      return "已扫码，请在手机上确认登录";
    case 4:
      return "登录成功";
    default:
      return "请使用酷狗音乐 App 扫码登录";
  }
});

/**
 * 获取二维码
 */
const loadQr = async () => {
  pauseCheck();
  loading.value = true;
  expired.value = false;
  qrImage.value = "";
  status.value = 1;
  try {
    const keyRes = await kugouQrKey();
    const key = keyRes?.data?.qrcode;
    if (!key) throw new Error("获取二维码失败");
    qrKey.value = key;
    const createRes = await kugouQrCreate(key);
    qrImage.value = createRes?.data?.base64 || keyRes?.data?.qrcode_img || "";
    loading.value = false;
    resumeCheck();
  } catch (error) {
    loading.value = false;
    console.error("[KuGou] 获取登录二维码失败：", error);
    window.$message.error("获取酷狗登录二维码失败");
  }
};

/**
 * 检查扫码状态
 */
const checkStatus = async () => {
  if (!qrKey.value) return;
  try {
    const res = await kugouQrCheck(qrKey.value);
    const data = res?.data || {};
    status.value = Number(data.status ?? 1);
    if (status.value === 0) {
      pauseCheck();
      expired.value = true;
    } else if (status.value === 4 && data.token && data.userid) {
      pauseCheck();
      await kugouStore.saveLogin(String(data.token), String(data.userid));
      window.$message.success("酷狗音乐登录成功");
      emit("success");
    }
  } catch (error) {
    console.error("[KuGou] 检查扫码状态失败：", error);
  }
};

const { pause: pauseCheck, resume: resumeCheck } = useIntervalFn(checkStatus, 1500, {
  immediate: false,
});

onMounted(loadQr);
onBeforeUnmount(pauseCheck);
</script>

<style scoped lang="scss">
.kugou-login {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 40px 20px;
  .tip-alert {
    max-width: 420px;
  }
  .qr-wrapper {
    padding: 12px;
    border-radius: 12px;
    background-color: var(--n-color-embedded);
  }
  .qr {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 180px;
    height: 180px;
  }
  .qr-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tip {
    font-size: 14px;
  }
}
</style>
