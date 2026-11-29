"""
前端核心功能测试
测试重构后的前端 JavaScript 模块是否正常工作
"""

import sys
import os
import json
import tempfile
import shutil
from pathlib import Path
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import time
import subprocess
import threading
import urllib.request

BASE_URL = "http://127.0.0.1:8001"

class TestFrontend:
    def __init__(self):
        self.driver = None
        self.server_process = None
        self.temp_dir = None
        self.original_cwd = None
    
    def setup(self):
        """设置测试环境"""
        print("🔧 设置前端测试环境...")
        
        # 设置 Chrome 选项
        chrome_options = Options()
        chrome_options.add_argument("--headless")  # 无头模式
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
        chrome_options.add_argument("--disable-gpu")
        
        try:
            self.driver = webdriver.Chrome(options=chrome_options)
            print("✅ Chrome WebDriver 初始化成功")
        except Exception as e:
            print(f"⚠️ Chrome WebDriver 初始化失败，跳过浏览器测试: {e}")
            return False
        
        # 启动服务器
        try:
            project_root = Path(__file__).parent.parent

            # 用当前解释器启动，确保与测试同一虚拟环境；独立端口避免撞上开发服务器
            self.server_process = subprocess.Popen(
                [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "8001"],
                cwd=project_root,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )

            # 轮询直到 API 可用
            for _ in range(50):
                try:
                    urllib.request.urlopen(f"{BASE_URL}/api/config", timeout=1)
                    print("✅ 测试服务器启动成功")
                    return True
                except OSError:
                    time.sleep(0.2)
            print("❌ 测试服务器未能在 10 秒内就绪")
            return False
            
        except Exception as e:
            print(f"❌ 服务器启动失败: {e}")
            return False
    
    def teardown(self):
        """清理测试环境"""
        if self.driver:
            self.driver.quit()
            print("✅ WebDriver 已关闭")
        
        if self.server_process:
            self.server_process.terminate()
            self.server_process.wait()
            print("✅ 测试服务器已关闭")
    
    def test_page_load(self):
        """测试页面加载"""
        try:
            self.driver.get(BASE_URL)
            
            # 等待页面标题加载
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.TAG_NAME, "title"))
            )
            
            title = self.driver.title
            assert "TypeQuest" in title
            print("✅ 页面加载测试通过")
            return True
            
        except Exception as e:
            print(f"❌ 页面加载测试失败: {e}")
            return False
    
    def test_vue_app_initialization(self):
        """测试 Vue 应用初始化"""
        try:
            # 等待 Vue 应用加载
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.CLASS_NAME, "typing-game-app"))
            )
            
            # 检查是否有游戏控制元素
            game_buttons = self.driver.find_elements(By.CLASS_NAME, "game-buttons")
            assert len(game_buttons) > 0
            
            print("✅ Vue 应用初始化测试通过")
            return True
            
        except Exception as e:
            print(f"❌ Vue 应用初始化测试失败: {e}")
            return False
    
    def test_game_store_initialization(self):
        """测试游戏状态管理初始化"""
        try:
            # 检查 gameStore 是否存在
            game_store_exists = self.driver.execute_script(
                "return typeof window.gameStore !== 'undefined'"
            )
            assert game_store_exists
            
            # 检查 errorHandler 是否存在
            error_handler_exists = self.driver.execute_script(
                "return typeof window.errorHandler !== 'undefined'"
            )
            assert error_handler_exists
            
            # 检查 performanceMonitor 是否存在
            performance_monitor_exists = self.driver.execute_script(
                "return typeof window.performanceMonitor !== 'undefined'"
            )
            assert performance_monitor_exists
            
            print("✅ 游戏状态管理初始化测试通过")
            return True
            
        except Exception as e:
            print(f"❌ 游戏状态管理初始化测试失败: {e}")
            return False
    
    def test_basic_game_functionality(self):
        """测试基础游戏功能"""
        try:
            start_button = self.driver.find_element(By.CSS_SELECTOR, ".game-buttons .btn-primary")
            self.driver.execute_script("arguments[0].click();", start_button)
            time.sleep(1)

            game_started = self.driver.execute_script(
                "return window.gameStore ? window.gameStore.getState('game').isPlaying : false"
            )
            assert game_started, "点击开始后游戏未进入进行中状态"
            print("✅ 基础游戏功能测试通过")
            return True
                
        except Exception as e:
            print(f"❌ 基础游戏功能测试失败: {e}")
            return False
    
    def test_error_handling(self):
        """测试错误处理"""
        try:
            # 测试错误处理是否正常工作
            error_handler_working = self.driver.execute_script("""
                try {
                    if (window.errorHandler) {
                        window.errorHandler.handleError(
                            window.errorHandler.createError('test', '测试错误', {}),
                            false
                        );
                        return true;
                    }
                    return false;
                } catch (e) {
                    return false;
                }
            """)
            
            assert error_handler_working
            print("✅ 错误处理测试通过")
            return True
            
        except Exception as e:
            print(f"❌ 错误处理测试失败: {e}")
            return False
    
    def run_all_tests(self):
        """运行所有前端测试"""
        print("🧪 开始运行前端功能测试...")
        
        if not self.setup():
            print("❌ 测试环境设置失败，跳过前端测试")
            return False
        
        try:
            tests = [
                self.test_page_load,
                self.test_vue_app_initialization,
                self.test_game_store_initialization,
                self.test_basic_game_functionality,
                self.test_error_handling
            ]
            
            passed = 0
            total = len(tests)
            
            for test in tests:
                if test():
                    passed += 1
            
            print(f"🎉 前端测试完成: {passed}/{total} 个测试通过")
            return passed == total
            
        except Exception as e:
            print(f"❌ 前端测试运行失败: {e}")
            return False
        
        finally:
            self.teardown()

if __name__ == "__main__":
    tester = TestFrontend()
    success = tester.run_all_tests()
    exit(0 if success else 1)
