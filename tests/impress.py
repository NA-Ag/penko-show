"""Verify exported slides against local Impress without changing the test files."""
import uno, subprocess, time, os, json
from pathlib import Path
from com.sun.star.beans import PropertyValue
def prop(k,v):
    p=PropertyValue(); p.Name=k; p.Value=v
    return p
root=Path.cwd()
pipe='penko_show_'+str(os.getpid())
proc=subprocess.Popen(['libreoffice','-env:UserInstallation='+(root/'.checks/impress-profile').as_uri(),'--headless','--norestore','--nodefault','--accept=pipe,name='+pipe+';urp;StarOffice.ComponentContext'])
doc=None
try:
    ctx=uno.getComponentContext()
    resolver=ctx.ServiceManager.createInstanceWithContext('com.sun.star.bridge.UnoUrlResolver',ctx)
    for i in range(100):
        try:
            remote=resolver.resolve('uno:pipe,name='+pipe+';urp;StarOffice.ComponentContext')
            break
        except Exception: time.sleep(.15)
    desktop=remote.ServiceManager.createInstanceWithContext('com.sun.star.frame.Desktop',remote)
    import zipfile, xml.etree.ElementTree as ET
    for engine in ('chromium','firefox'):
        for label,count in [('precision',1),('drawing',2)]:
            path=root/'.checks'/(label+'-'+engine+'.pptx')
            if not path.exists(): continue
            doc=desktop.loadComponentFromURL(path.as_uri(),'_blank',0,(prop('Hidden',True),))
            slide=doc.getDrawPages().getByIndex(0)
            assert slide.Count==count
            if label=='precision':
                shape=slide.getByIndex(0)
                print(engine,shape.RotateAngle,shape.FillStyle)
                output=remote.ServiceManager.createInstanceWithContext("com.sun.star.drawing.GraphicExportFilter",remote)
                output.setSourceDocument(slide)
                output.filter((prop("URL",path.with_suffix(".png").as_uri().replace("precision-","impress-")),prop("MediaType","image/png")))
                assert abs(shape.RotateAngle-3000)<2  # Horizontally mirrored test object
                assert shape.FillStyle.value=='GRADIENT'
            else:
                print(engine,[shape.ShapeType for shape in slide])
                assert all('GraphicObject' not in shape.ShapeType for shape in slide)
            doc.close(True)
            doc=None
        assets=root/'.checks'/('assets-'+engine+'.pptx')
        if assets.exists():
            doc=desktop.loadComponentFromURL(assets.as_uri(),'_blank',0,(prop('Hidden',True),))
            slide=doc.getDrawPages().getByIndex(0)
            assert slide.Count==3 and all('GraphicObject' in shape.ShapeType for shape in slide)
            doc.close(True)
            doc=None
        design=root/'.checks'/('design-'+engine+'.pptx')
        if design.exists():
            doc=desktop.loadComponentFromURL(design.as_uri(),'_blank',0,(prop('Hidden',True),))
            slides=doc.getDrawPages()
            assert slides.Count==5
            for i in range(slides.Count):
                slide=slides.getByIndex(i)
                labels=[getattr(s,'String','') for s in slide]
                assert ('Studio' in labels)==(i>0)
                assert sum('GraphicObject' in s.ShapeType for s in slide)==int(i>0)
                if i: assert str(i+1) in labels
            print(engine,'verified cover exception and four master layers')
            doc.close(True)
            doc=None
        data=root/'.checks'/(engine+'-data.pptx')
        if data.exists():
            doc=desktop.loadComponentFromURL(data.as_uri(),'_blank',0,(prop('Hidden',True),))
            page=doc.getDrawPages().getByIndex(0)
            labels=[getattr(o,'String','') for o in page]
            assert all(label in labels for label in ('North','-10','South','20','Research','Alex','Plan','Launch')),labels
            print(engine,page.Count,'editable data objects')
            doc.close(True)
            doc=None
        for suffix in ('-notes','-public',''):
            path=root/'.checks'/(engine+suffix+'.pptx')
            with zipfile.ZipFile(path) as package:
                assert package.testzip() is None
                for part in package.namelist():
                    if part.endswith(('.xml','.rels')):
                        xml=package.read(part)
                        ET.fromstring(xml)
                        if suffix!='-notes': assert b'Speaker only' not in xml
            doc=desktop.loadComponentFromURL(path.as_uri(),'_blank',0,(prop('Hidden',True),prop('ReadOnly',False)))
            slides=doc.getDrawPages()
            assert slides.Count==3
            slide=slides.getByIndex(0)
            shapes=[slide.getByIndex(i) for i in range(slide.Count)]
            notes=slide.getNotesPage()
            words=' '.join(getattr(notes.getByIndex(i),'String','') for i in range(notes.Count))
            print(path.name,slide.Count,'objects',repr(words),flush=True)
            assert ('Speaker only & <test>' in words)==(suffix=='-notes')
            assert ('Segunda línea' in words)==(suffix=='-notes')
            assert sum('GraphicObject' in s.ShapeType for s in shapes)==1
            if suffix:
                assert len(shapes)==9
                title=next(s for s in shapes if getattr(s,'String','')=='Local test')
                title.String='Edited in Impress'
                assert title.String=='Edited in Impress'
                if suffix=='-notes':
                    doc.storeToURL((root/'.checks'/(engine+'-resaved.pptx')).as_uri(),(prop('FilterName','Impress MS PowerPoint 2007 XML'),prop('Overwrite',True)))
                    exporter=remote.ServiceManager.createInstanceWithContext('com.sun.star.drawing.GraphicExportFilter',remote)
                    exporter.setSourceDocument(slides.getByIndex(2))
                    exporter.filter((prop('URL',(root/'.checks'/(engine+'-closing.png')).as_uri()),prop('MediaType','image/png')))
                assert 'Explore' in [getattr(s,'String','') for s in slides.getByIndex(1)]
            else: assert slide.Count==1
            doc.setModified(False)
            doc.close(True)
            doc=None
finally:
    if doc:
        doc.setModified(False)
        doc.close(True)
    if 'desktop' in globals():desktop.terminate()
    proc.wait(timeout=15)
