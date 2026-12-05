# 여러 발음이 있는 단어: 게임 한국어 뜻에 맞는 발음 (사람이 고름)
import re
_T = '''吧:ba 比:bǐ 别:bié 差:chà 出来:chū lái 打:dǎ 地方:dì fang 东西:dōng xi 多少:duō shao 分:fēn 干:gàn 告诉:gào su 个:gè 过:guò 好:hǎo 好吃:hǎo chī 号:hào 喝:hē 和:hé 几:jǐ 间:jiān 教:jiāo 看:kàn 累:lèi 吗:ma 哪:nǎ 那:nà 难:nán 女人:nǚ rén 跑:pǎo 起来:qǐ lái 上:shàng 少:shǎo 要:yào 雨:yǔ 远:yuǎn 正:zhèng 中:zhōng 子:zǐ
啊:a 背:bèi 边:biān 草:cǎo 场:chǎng 称:chēng 当:dāng 当时:dāng shí 倒:dǎo 发:fā 高中:gāo zhōng 更:gèng 故事:gù shi 过来:guò lái 过去:guò qù 好事:hǎo shì 假:jiǎ 节:jié 凉:liáng 片:piàn 通:tōng 头:tóu 为:wèi 喂:wèi 脏:zāng 占:zhàn 只:zhǐ
把:bǎ 本事:běn shi 工夫:gōng fu 化:huà 结实:jiē shi 尽量:jǐn liàng 精神:jīng shén 空:kōng 强:qiáng 生意:shēng yi 压:yā 种:zhǒng 转:zhuǎn
冲:chōng 处:chǔ 刺:cì 大方:dà fang 大爷:dà ye 倒车:dào chē 恶心:ě xīn 划:huà 结:jié 尽快:jǐn kuài 卷:juǎn 老公:lǎo gōng 量:liáng 摸:mō 妻子:qī zi 切:qiē 人家:rén jia 散:sàn 扫:sǎo 刷:shuā 挑:tiāo 土地:tǔ dì 王:wáng 鲜:xiān 应:yīng 转动:zhuàn dòng
叉:chā 答:dá 待:dài 当年:dāng nián 挡:dǎng 跟前:gēn qián 汗:hàn 夹:jiā 将:jiāng 可:kě 令:lìng 喷:pēn 匹:pǐ 抢:qiǎng 扇:shān 稍:shāo 说法:shuō fa 吐:tǔ 言语:yán yǔ 涨:zhǎng 挣:zhèng
下个月:xià ge yuè 上个月:shàng ge yuè 挨:ái 背着:bēi zhe 当天:dàng tiān 档:dàng 服:fú 杆:gān 好学:hào xué 横:héng 混:hùn 解:jiě 尽:jìn 据:jù 开通:kāi tōng 看好:kàn hǎo 啦:la 嘛:ma 蒙:méng 磨:mó 泥:ní 泡:pào 铺:pū 塞:sāi 踏:tà 趟:tàng 同:tóng 哇:wā 与:yǔ 晕:yūn 扎:zhā 炸:zhá 正当:zhèng dàng 钻:zuān 作:zuò'''
PREF = {k: v.strip() for k, v in re.findall(r'([\u4e00-\u9fff]+):([^\u4e00-\u9fff]+?)(?=\s+[\u4e00-\u9fff]|\s*$)', _T.replace('\n', ' '))}
